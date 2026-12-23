import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Calendar,
  Users,
  Armchair,
  TrendingUp,
  Edit3,
  Ban,
  Trash2,
  ClipboardList,
  MapPin,
} from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EventModal from '../components/EventModal';
import ConfirmDialog from '../components/ConfirmDialog';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatTime } from '../utils/format';

export default function OrganizerDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [recentRegs, setRecentRegs] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [stats, setStats] = useState({
    totalEvents: 0,
    upcomingEvents: 0,
    totalRegistrations: 0,
    totalAvailableSeats: 0,
    fillRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isAdmin = user?.role === 'admin';

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/organizer/dashboard');
      setEvents(data.events || []);
      setRecentRegs(data.recentRegistrations || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load organizer dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (isAdmin) {
      api
        .get('/admin/users')
        .then((res) => {
          setOrganizers((res.data.data || []).filter((u) => u.role === 'organizer' || u.role === 'admin'));
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleSaveEvent = async (payload) => {
    setSubmitting(true);
    try {
      if (editingEvent) {
        const { data } = await api.put(`/events/${editingEvent._id}`, payload);
        showToast(data.message || 'Event updated!', 'success');
      } else {
        const { data } = await api.post('/events', payload);
        showToast(data.message || 'Event published!', 'success');
      }
      setModalOpen(false);
      setEditingEvent(null);
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save event.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelEvent = async () => {
    if (!cancelTarget) return;
    setSubmitting(true);
    try {
      const { data } = await api.patch(`/events/${cancelTarget._id}/cancel`, { reason: cancelReason });
      showToast(data.message || 'Event cancelled.', 'success');
      setCancelTarget(null);
      setCancelReason('');
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel event.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const { data } = await api.delete(`/events/${deleteTarget._id}`);
      showToast(data.message || 'Event deleted.', 'success');
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete event.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout
      title={isAdmin ? 'Event Manager' : 'Organizer Dashboard'}
      subtitle={
        isAdmin
          ? 'Manage all campus events, monitor seat availability, and view attendees.'
          : 'You can manage only events assigned to or created by your account.'
      }
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-ink-muted">
            Showing <span className="font-bold text-lavender-700">{events.length}</span> authorized{' '}
            {events.length === 1 ? 'event' : 'events'}
          </p>
          <button
            onClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> Create Event
          </button>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Managed Events"
            value={stats.totalEvents}
            icon={Calendar}
            tone="lavender"
            hint={`${stats.upcomingEvents} upcoming`}
          />
          <StatCard
            label="Total Registrations"
            value={stats.totalRegistrations}
            icon={Users}
            tone="indigo"
            hint="Active confirmed seats"
          />
          <StatCard
            label="Available Seats"
            value={stats.totalAvailableSeats}
            icon={Armchair}
            tone="violet"
            hint="Across active events"
          />
          <StatCard
            label="Average Fill Rate"
            value={`${stats.fillRate}%`}
            icon={TrendingUp}
            tone="soft"
            hint="Seats filled vs capacity"
          />
        </div>

        {/* Events Management Table */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-lavender-100 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-lavender-600" /> Authorized Events
            </h2>
          </div>

          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-lavender-50 animate-pulse" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="p-12 text-center">
              <Calendar className="h-10 w-10 text-lavender-300 mx-auto" />
              <h3 className="mt-3 text-base font-bold text-ink">No events assigned yet</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Create your first event or ask an administrator to assign you to an event.
              </p>
              <button
                onClick={() => {
                  setEditingEvent(null);
                  setModalOpen(true);
                }}
                className="btn-primary mt-5"
              >
                <Plus className="h-4 w-4" /> Create Event
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-lavender-50/70 text-[11px] font-bold uppercase tracking-wider text-ink-subtle border-b border-lavender-100">
                    <th className="px-6 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Schedule</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Seats & Fill</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lavender-100/80 text-sm">
                  {events.map((ev) => (
                    <tr key={ev._id} className="hover:bg-lavender-50/40 transition-colors">
                      <td className="px-6 py-4">
                        <Link
                          to={`/events/${ev._id}`}
                          className="font-bold text-ink hover:text-lavender-700 transition-colors block"
                        >
                          {ev.title}
                        </Link>
                        <div className="mt-1 flex items-center gap-2 text-xs text-ink-muted">
                          <span className="pill-lavender !py-0.5 !px-2 !text-[10px]">{ev.category}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-lavender-400" />
                            {ev.venue}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-xs text-ink-muted">
                        <p className="font-semibold text-ink">{formatDate(ev.date)}</p>
                        <p>{formatTime(ev.date)}</p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <StatusBadge status={ev.registrationStatus} />
                      </td>
                      <td className="px-4 py-4 min-w-[160px]">
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="text-ink">
                            {ev.registeredCount}/{ev.maxCapacity}
                          </span>
                          <span className="text-lavender-700">{ev.availableSeats} left</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-lavender-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              ev.registrationStatus === 'full'
                                ? 'bg-rose-500'
                                : 'bg-gradient-to-r from-lavender-600 to-lavender-400'
                            }`}
                            style={{ width: `${ev.fillPercentage || 0}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/organizer/events/${ev._id}/attendees`}
                            className="rounded-lg bg-lavender-100 px-3 py-1.5 text-xs font-bold text-lavender-700 hover:bg-lavender-200 transition-colors"
                          >
                            Attendees
                          </Link>
                          <button
                            onClick={() => {
                              setEditingEvent(ev);
                              setModalOpen(true);
                            }}
                            title="Edit event"
                            className="rounded-lg border border-lavender-200 bg-white p-1.5 text-ink-muted hover:text-lavender-700 hover:border-lavender-300"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {ev.status !== 'cancelled' && (
                            <button
                              onClick={() => setCancelTarget(ev)}
                              title="Cancel event"
                              className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteTarget(ev)}
                            title="Delete event"
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Registrations */}
        {recentRegs.length > 0 && (
          <div className="card p-6">
            <h2 className="text-base font-extrabold text-ink mb-4">Recent Student Registrations</h2>
            <div className="divide-y divide-lavender-100">
              {recentRegs.map((reg) => (
                <div key={reg._id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <span className="font-bold text-ink">{reg.student?.name}</span>{' '}
                    <span className="text-ink-muted text-xs">({reg.student?.email})</span>
                    <span className="text-ink-muted"> registered for </span>
                    <span className="font-semibold text-lavender-700">{reg.event?.title}</span>
                  </div>
                  <span className="text-xs font-medium text-ink-subtle">
                    {formatDate(reg.registeredAt)} · {formatTime(reg.registeredAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <EventModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
        initialEvent={editingEvent}
        organizers={organizers}
        isAdmin={isAdmin}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title={`Cancel "${cancelTarget?.title}"?`}
        message="This stops any new student registrations for this event."
        confirmLabel="Cancel Event"
        danger
        loading={submitting}
        onConfirm={handleCancelEvent}
        onCancel={() => {
          setCancelTarget(null);
          setCancelReason('');
        }}
      >
        <input
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Optional cancellation reason..."
          className="input-field"
        />
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        message="This permanently removes the event and all associated student registrations."
        confirmLabel="Delete Permanently"
        danger
        loading={submitting}
        onConfirm={handleDeleteEvent}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}
