import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, TicketCheck, ShieldCheck, Search, Plus, UserPlus, X } from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import EventModal from '../components/EventModal';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [stats, setStats] = useState({
    totalUsers: 0,
    studentsCount: 0,
    organizersCount: 0,
    totalEvents: 0,
    upcomingEvents: 0,
    totalActiveRegistrations: 0,
    fillRate: 0,
  });
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [tab, setTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [organizerSubmitting, setOrganizerSubmitting] = useState(false);
  const [organizerForm, setOrganizerForm] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, eventsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users', {
          params: {
            search: search.trim() || undefined,
            role: roleFilter !== 'all' ? roleFilter : undefined,
          },
        }),
        api.get('/events', { params: { timing: 'all', limit: 100 } }),
      ]);
      if (statsRes.data.stats) setStats(statsRes.data.stats);
      setUsers(usersRes.data.data || []);
      setEvents(eventsRes.data.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load admin console.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleRoleChange = async (userId, nextRole) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/role`, { role: nextRole });
      showToast(data.message || 'Role updated!', 'success');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update role.'), 'error');
    }
  };

  const handleToggleEventOrganizer = async (event, orgId) => {
    const currentIds = (event.authorizedOrganizers || []).map((o) => (typeof o === 'string' ? o : o._id));
    const exists = currentIds.includes(orgId);
    const updatedIds = exists ? currentIds.filter((id) => id !== orgId) : [...currentIds, orgId];
    try {
      const { data } = await api.patch(`/events/${event._id}/organizers`, {
        authorizedOrganizers: updatedIds,
      });
      showToast(data.message || 'Authorized organizers updated.', 'success');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update organizers.'), 'error');
    }
  };

  const handleCreateEvent = async (payload) => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/events', payload);
      showToast(data.message || 'Event published!', 'success');
      setCreateOpen(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not create event.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateOrganizer = async (e) => {
    e.preventDefault();
    setOrganizerSubmitting(true);
    try {
      const { data } = await api.post('/admin/users/organizers', organizerForm);
      showToast(data.message || 'Organizer account created.', 'success');
      setOrganizerForm({ name: '', email: '', password: '', department: '' });
      setOrganizerOpen(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not create organizer account.'), 'error');
    } finally {
      setOrganizerSubmitting(false);
    }
  };

  const organizerAccounts = users.filter((u) => u.role === 'organizer' || u.role === 'admin');

  return (
    <Layout
      title="Admin Console"
      subtitle="Platform-wide oversight: manage user roles, assign authorized organizers, and publish events."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border border-lavender-200 bg-white p-1 shadow-soft">
            {[
              { id: 'users', label: 'User Roles' },
              { id: 'permissions', label: 'Organizer Assignments' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-lavender-600 to-lavender-500 text-white shadow-soft'
                    : 'text-ink-muted hover:text-lavender-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Create Event
          </button>
        </div>

        {/* Platform Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Users"
            value={stats.totalUsers}
            icon={Users}
            tone="lavender"
            hint={`${stats.studentsCount} students · ${stats.organizersCount} organizers`}
          />
          <StatCard
            label="Total Events"
            value={stats.totalEvents}
            icon={Calendar}
            tone="indigo"
            hint={`${stats.upcomingEvents} upcoming`}
          />
          <StatCard
            label="Registrations"
            value={stats.totalActiveRegistrations}
            icon={TicketCheck}
            tone="violet"
            hint="Active confirmed seats"
          />
          <StatCard
            label="Seat Utilization"
            value={`${stats.fillRate}%`}
            icon={ShieldCheck}
            tone="soft"
            hint="Campus-wide fill rate"
          />
        </div>

        {tab === 'users' ? (
          <div className="card overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-lavender-100 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search users by name, email, or student ID..."
                    className="input-field pl-10"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="input-field sm:w-44"
                >
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="organizer">Organizers</option>
                  <option value="admin">Admins</option>
                </select>
                <button type="button" onClick={() => setOrganizerOpen((open) => !open)} className="btn-primary whitespace-nowrap">
                  {organizerOpen ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  {organizerOpen ? 'Cancel' : 'Create Organizer'}
                </button>
              </div>
              {organizerOpen && (
                <form onSubmit={handleCreateOrganizer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-2xl bg-lavender-50/70 p-3">
                  <input
                    required
                    minLength={2}
                    value={organizerForm.name}
                    onChange={(e) => setOrganizerForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Full name"
                    className="input-field"
                  />
                  <input
                    required
                    type="email"
                    value={organizerForm.email}
                    onChange={(e) => setOrganizerForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="Organizer email"
                    className="input-field"
                  />
                  <input
                    required
                    minLength={6}
                    type="password"
                    value={organizerForm.password}
                    onChange={(e) => setOrganizerForm((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="Password"
                    className="input-field"
                  />
                  <input
                    value={organizerForm.department}
                    onChange={(e) => setOrganizerForm((prev) => ({ ...prev, department: e.target.value }))}
                    placeholder="Department"
                    className="input-field"
                  />
                  <button type="submit" disabled={organizerSubmitting} className="btn-primary justify-center">
                    {organizerSubmitting ? 'Creating...' : 'Create Account'}
                  </button>
                </form>
              )}
            </div>

            {loading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-lavender-50 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-lavender-50/70 text-[11px] font-bold uppercase tracking-wider text-ink-subtle border-b border-lavender-100">
                      <th className="px-6 py-3.5">User</th>
                      <th className="px-4 py-3.5">Department</th>
                      <th className="px-4 py-3.5">Current Role</th>
                      <th className="px-6 py-3.5 text-right">Change Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lavender-100/80 text-sm">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-lavender-50/40 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-ink">{u.name}</p>
                          <p className="text-xs text-ink-muted">{u.email}</p>
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-muted">
                          {u.department || '—'}
                          {u.studentId ? ` · ${u.studentId}` : ''}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={u.role} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            className="rounded-xl border border-lavender-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink focus:border-lavender-500 focus:outline-none"
                          >
                            <option value="student">student</option>
                            <option value="organizer">organizer</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              Toggle which organizers are authorized to edit, cancel, and inspect attendees for each event.
            </p>
            {events.map((ev) => {
              const assignedIds = (ev.authorizedOrganizers || []).map((o) =>
                typeof o === 'string' ? o : o._id
              );
              return (
                <div key={ev._id} className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/events/${ev._id}`}
                        className="text-base font-bold text-ink hover:text-lavender-700"
                      >
                        {ev.title}
                      </Link>
                      <p className="text-xs text-ink-muted">
                        {formatDate(ev.date)} · {ev.venue} · {ev.registeredCount}/{ev.maxCapacity} seats
                      </p>
                    </div>
                    <StatusBadge status={ev.registrationStatus} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {organizerAccounts.map((org) => {
                      const active = assignedIds.includes(org._id);
                      return (
                        <button
                          key={org._id}
                          onClick={() => handleToggleEventOrganizer(ev, org._id)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                            active
                              ? 'border-lavender-600 bg-lavender-600 text-white shadow-xs'
                              : 'border-lavender-200 bg-lavender-50/50 text-ink-muted hover:border-lavender-400'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {org.name} ({org.role})
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <EventModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateEvent}
        organizers={organizerAccounts}
        isAdmin
        submitting={submitting}
      />
    </Layout>
  );
}
