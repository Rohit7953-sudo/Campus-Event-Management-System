import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Users,
  Armchair,
  CheckCircle2,
  Download,
  ShieldAlert,
  Percent,
} from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate, formatTime } from '../utils/format';

export default function EventAttendees() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [summary, setSummary] = useState({
    totalRegistrations: 0,
    availableSeats: 0,
    maxCapacity: 0,
    fillPercentage: 0,
    checkedInCount: 0,
    registrationStatus: 'open',
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('confirmed');
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState('');

  const loadAttendees = useCallback(async () => {
    setLoading(true);
    setAccessDenied('');
    try {
      const { data } = await api.get(`/events/${id}/registrations`, {
        params: { search: search.trim() || undefined, status: statusFilter },
      });
      setEvent(data.event);
      setAttendees(data.data || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load attendees.');
      if (err.response?.status === 403) {
        setAccessDenied(msg);
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [id, search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadAttendees, 200);
    return () => clearTimeout(timer);
  }, [loadAttendees]);

  const handleToggleCheckIn = async (reg) => {
    try {
      const { data } = await api.patch(`/events/${id}/registrations/${reg._id}/checkin`, {
        checkedIn: !reg.checkedIn,
      });
      showToast(data.message, 'success');
      loadAttendees();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update check-in status.'), 'error');
    }
  };

  const handleExportCsv = () => {
    if (attendees.length === 0) return;
    const headers = ['Name', 'Email', 'Student ID', 'Department', 'Status', 'Checked In', 'Registered At'];
    const rows = attendees.map((r) => [
      r.student?.name || '',
      r.student?.email || '',
      r.student?.studentId || '',
      r.student?.department || '',
      r.status,
      r.checkedIn ? 'Yes' : 'No',
      new Date(r.registeredAt).toISOString(),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(event?.title || 'attendees').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (accessDenied) {
    return (
      <Layout title="Access Denied">
        <div className="card p-12 text-center max-w-lg mx-auto">
          <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto" />
          <h2 className="mt-4 text-xl font-extrabold text-ink">Unauthorized Event Access</h2>
          <p className="mt-2 text-sm text-ink-muted">{accessDenied}</p>
          <Link to="/organizer" className="btn-primary mt-6">
            Back to My Authorized Events
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={event ? `Attendees · ${event.title}` : 'Event Attendees'}
      subtitle={event ? `${formatDate(event.date)} · ${event.venue}` : 'Loading event attendees...'}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/organizer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-lavender-700 hover:text-lavender-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Organizer Dashboard
          </Link>
          <button
            onClick={handleExportCsv}
            disabled={attendees.length === 0}
            className="btn-secondary !py-2 !text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Registered"
            value={summary.totalRegistrations}
            icon={Users}
            tone="lavender"
            hint={`Out of ${summary.maxCapacity} seats`}
          />
          <StatCard
            label="Available Seats"
            value={summary.availableSeats}
            icon={Armchair}
            tone="indigo"
            hint={`Status: ${summary.registrationStatus.replace('_', ' ')}`}
          />
          <StatCard
            label="Checked In"
            value={summary.checkedInCount}
            icon={CheckCircle2}
            tone="violet"
            hint="Marked present"
          />
          <StatCard
            label="Capacity Filled"
            value={`${summary.fillPercentage}%`}
            icon={Percent}
            tone="soft"
            hint="Real-time seat tracking"
          />
        </div>

        {/* Search & Filter */}
        <div className="card p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search registered students by name, email, or student ID..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field sm:w-48"
          >
            <option value="confirmed">Confirmed Only</option>
            <option value="cancelled">Cancelled Only</option>
            <option value="all">All Records</option>
          </select>
        </div>

        {/* Attendees Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-lavender-50 animate-pulse" />
              ))}
            </div>
          ) : attendees.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="h-10 w-10 text-lavender-300 mx-auto" />
              <p className="mt-3 text-base font-bold text-ink">No matching students found</p>
              <p className="mt-1 text-sm text-ink-muted">
                {search ? 'Try clearing your search filter.' : 'No students have registered for this event yet.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-lavender-50/70 text-[11px] font-bold uppercase tracking-wider text-ink-subtle border-b border-lavender-100">
                    <th className="px-6 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Student ID</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Registered</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Check-In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lavender-100/80 text-sm">
                  {attendees.map((reg) => (
                    <tr key={reg._id} className="hover:bg-lavender-50/40 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-ink">{reg.student?.name || 'Unknown'}</p>
                        <p className="text-xs text-ink-muted">{reg.student?.email}</p>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-ink-muted">
                        {reg.student?.studentId || '—'}
                      </td>
                      <td className="px-4 py-4 text-xs text-ink-muted">
                        {reg.student?.department || '—'}
                      </td>
                      <td className="px-4 py-4 text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(reg.registeredAt)} · {formatTime(reg.registeredAt)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        {reg.status === 'confirmed' ? (
                          <button
                            onClick={() => handleToggleCheckIn(reg)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                              reg.checkedIn
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-white border-lavender-200 text-ink-muted hover:border-lavender-400 hover:text-lavender-700'
                            }`}
                          >
                            {reg.checkedIn ? 'Checked In' : 'Mark Present'}
                          </button>
                        ) : (
                          <span className="text-xs text-ink-subtle">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
