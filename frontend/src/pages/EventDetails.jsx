import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Edit3,
  Ban,
  Timer,
} from 'lucide-react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import EventModal from '../components/EventModal';
import ConfirmDialog from '../components/ConfirmDialog';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatTime, getCountdown, getInitials, getCategoryGradient } from '../utils/format';

export default function EventDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [unregisterOpen, setUnregisterOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load event details.'), 'error');
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  useEffect(() => {
    if (user?.role === 'admin') {
      api
        .get('/admin/users')
        .then((res) => {
          setOrganizers((res.data.data || []).filter((u) => u.role === 'organizer' || u.role === 'admin'));
        })
        .catch(() => {});
    }
  }, [user]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    setActionLoading(true);
    try {
      const { data } = await api.post(`/events/${id}/register`);
      showToast(data.message || 'Successfully registered!', 'success');
      await loadEvent();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not register.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!event?.myRegistrationId) return;
    setActionLoading(true);
    try {
      const { data } = await api.delete(`/registrations/${event.myRegistrationId}`);
      showToast(data.message || 'Registration cancelled.', 'success');
      setUnregisterOpen(false);
      await loadEvent();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel registration.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateEvent = async (payload) => {
    setActionLoading(true);
    try {
      const { data } = await api.put(`/events/${id}`, payload);
      showToast(data.message || 'Event updated!', 'success');
      setEditOpen(false);
      await loadEvent();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update event.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelEvent = async () => {
    setActionLoading(true);
    try {
      const { data } = await api.patch(`/events/${id}/cancel`, { reason: cancelReason });
      showToast(data.message || 'Event cancelled.', 'success');
      setCancelModalOpen(false);
      setCancelReason('');
      await loadEvent();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel event.'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Event Details">
        <div className="card p-10 animate-pulse h-80" />
      </Layout>
    );
  }

  if (!event) {
    return (
      <Layout title="Event Not Found">
        <div className="card p-12 text-center">
          <AlertCircle className="h-10 w-10 text-rose-400 mx-auto" />
          <h2 className="mt-3 text-lg font-bold text-ink">Event unavailable</h2>
          <p className="mt-1 text-sm text-ink-muted">The event ID may be invalid or the event was removed.</p>
          <Link to="/events" className="btn-primary mt-5">
            Back to Events
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={event.title} subtitle={`${event.category} · ${event.venue}`}>
      <div className="space-y-6">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-lavender-700 hover:text-lavender-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Browse Events
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${getCategoryGradient(event.category)} text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-soft`}
                  >
                    {getInitials(event.category)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={event.registrationStatus} />
                      <span className="pill-lavender">{event.category}</span>
                      <span className="rounded-full bg-purple-50 border border-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                        {event.level}
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                      {event.title}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      Hosted by{' '}
                      <span className="font-semibold text-ink">
                        {event.organizerName || event.createdBy?.name || 'Campus Administration'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {event.status === 'cancelled' && (
                <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5">
                  <Ban className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">This event has been cancelled.</p>
                    {event.cancellationReason && <p className="mt-0.5 text-xs">{event.cancellationReason}</p>}
                  </div>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-lavender-50/70 p-4 border border-lavender-100">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-white text-lavender-600 flex items-center justify-center shadow-xs">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-ink-subtle uppercase">Event Date</p>
                    <p className="text-sm font-bold text-ink">{formatDate(event.date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-white text-lavender-600 flex items-center justify-center shadow-xs">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-ink-subtle uppercase">Time</p>
                    <p className="text-sm font-bold text-ink">
                      {formatTime(event.date)}
                      {event.endTime ? ` - ${event.endTime}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-white text-lavender-600 flex items-center justify-center shadow-xs">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-ink-subtle uppercase">Venue</p>
                    <p className="text-sm font-bold text-ink">{event.venue}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-white text-lavender-600 flex items-center justify-center shadow-xs">
                    <Timer className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-ink-subtle uppercase">Registration Deadline</p>
                    <p className="text-sm font-bold text-ink">
                      {formatDate(event.registrationDeadline)} · {formatTime(event.registrationDeadline)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="text-sm font-bold text-ink uppercase tracking-wide">About this Event</h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
              </div>

              {event.tags?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {event.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-lavender-50 border border-lavender-200 px-3 py-1 text-xs font-semibold text-lavender-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {event.authorizedOrganizers?.length > 0 && (
              <div className="card p-6">
                <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-lavender-600" /> Authorized Organizers
                </h3>
                <div className="mt-3 flex flex-wrap gap-3">
                  {event.authorizedOrganizers.map((org) => (
                    <div
                      key={org._id}
                      className="flex items-center gap-2.5 rounded-2xl border border-lavender-100 bg-lavender-50/50 px-3.5 py-2"
                    >
                      <div className="h-8 w-8 rounded-full bg-lavender-200 text-lavender-800 text-xs font-bold flex items-center justify-center">
                        {getInitials(org.name)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-ink">{org.name}</p>
                        <p className="text-[11px] text-ink-muted">{org.department || org.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right sticky action card */}
          <div className="space-y-4">
            <div className="card p-6 sticky top-24">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-ink-subtle">
                  Seat Availability
                </span>
                <span className="text-xs font-bold text-lavender-700">
                  {event.isPast ? 'Ended' : getCountdown(event.date)}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-ink">{event.availableSeats}</span>
                <span className="text-sm font-medium text-ink-muted">
                  seats left of {event.maxCapacity}
                </span>
              </div>

              <div className="mt-3 h-2.5 w-full rounded-full bg-lavender-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    event.registrationStatus === 'full'
                      ? 'bg-rose-500'
                      : event.registrationStatus === 'cancelled'
                        ? 'bg-rose-300'
                        : 'bg-gradient-to-r from-lavender-600 to-lavender-400'
                  }`}
                  style={{ width: `${event.fillPercentage || 0}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-lavender-500" />
                  {event.registeredCount} registered
                </span>
                <span>{event.fillPercentage}% full</span>
              </div>

              <div className="mt-6 space-y-2.5">
                {user?.role === 'student' || !isAuthenticated ? (
                  event.isRegistered ? (
                    <>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 flex items-center justify-center gap-2">
                        <CheckCircle2 className="h-4 w-4" /> You are registered!
                      </div>
                      {event.isUpcoming && (
                        <button
                          onClick={() => setUnregisterOpen(true)}
                          className="btn-danger w-full"
                        >
                          Cancel My Registration
                        </button>
                      )}
                    </>
                  ) : event.canRegister ? (
                    <button
                      onClick={handleRegister}
                      disabled={actionLoading}
                      className="btn-primary w-full !py-3"
                    >
                      {actionLoading ? 'Registering...' : isAuthenticated ? 'Register Now' : 'Log In to Register'}
                    </button>
                  ) : (
                    <div className="rounded-xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-center text-sm font-semibold text-ink-muted">
                      {event.registrationStatus === 'full' && 'This event is currently full.'}
                      {event.registrationStatus === 'deadline_passed' && 'Registration deadline has passed.'}
                      {event.registrationStatus === 'completed' && 'This event has already ended.'}
                      {event.registrationStatus === 'cancelled' && 'This event has been cancelled.'}
                    </div>
                  )
                ) : null}

                {event.canManage && (
                  <div className="pt-3 mt-3 border-t border-lavender-100 space-y-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-lavender-700">
                      Authorized Management
                    </p>
                    <Link
                      to={`/organizer/events/${event._id}/attendees`}
                      className="btn-primary w-full"
                    >
                      <Users className="h-4 w-4" /> View Attendees ({event.registeredCount})
                    </Link>
                    <button onClick={() => setEditOpen(true)} className="btn-secondary w-full">
                      <Edit3 className="h-4 w-4" /> Edit Event
                    </button>
                    {event.status !== 'cancelled' && (
                      <button
                        onClick={() => setCancelModalOpen(true)}
                        className="btn-danger w-full"
                      >
                        <Ban className="h-4 w-4" /> Cancel Event
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <EventModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateEvent}
        initialEvent={event}
        organizers={organizers}
        isAdmin={user?.role === 'admin'}
        submitting={actionLoading}
      />

      <ConfirmDialog
        isOpen={cancelModalOpen}
        title="Cancel this event?"
        message="Students will no longer be able to register. Existing registrations will remain visible for record-keeping."
        confirmLabel="Cancel Event"
        danger
        loading={actionLoading}
        onConfirm={handleCancelEvent}
        onCancel={() => setCancelModalOpen(false)}
      >
        <input
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Optional reason for cancellation..."
          className="input-field"
        />
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={unregisterOpen}
        title="Cancel registration?"
        message={`Your seat for "${event.title}" will be released so other students can register.`}
        confirmLabel="Yes, Cancel Seat"
        danger
        loading={actionLoading}
        onConfirm={handleCancelRegistration}
        onCancel={() => setUnregisterOpen(false)}
      />
    </Layout>
  );
}
