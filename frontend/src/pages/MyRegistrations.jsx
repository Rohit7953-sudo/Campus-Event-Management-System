import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, TicketCheck, XCircle, ArrowRight } from 'lucide-react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate, formatTime } from '../utils/format';

export default function MyRegistrations() {
  const { showToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [stats, setStats] = useState({ registeredEvents: 0, completedEvents: 0, cancelledRegistrations: 0 });
  const [tab, setTab] = useState('confirmed');
  const [loading, setLoading] = useState(true);
  const [selectedReg, setSelectedReg] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/registrations/my');
      setRegistrations(data.data || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to fetch registrations.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleConfirmCancel = async () => {
    if (!selectedReg) return;
    setCancelling(true);
    try {
      const { data } = await api.delete(`/registrations/${selectedReg._id}`);
      showToast(data.message || 'Registration cancelled.', 'success');
      setSelectedReg(null);
      await loadRegistrations();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel registration.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const filtered = registrations.filter((reg) => {
    if (tab === 'cancelled') return reg.status === 'cancelled';
    if (tab === 'completed') return reg.status === 'confirmed' && reg.event?.isPast;
    return reg.status === 'confirmed' && !reg.event?.isPast;
  });

  return (
    <Layout
      title="My Registrations"
      subtitle="View your registered campus events and cancel upcoming seats when permitted."
    >
      <div className="space-y-6">
        <div className="inline-flex flex-wrap rounded-2xl border border-lavender-200 bg-white p-1 shadow-soft">
          {[
            { id: 'confirmed', label: `Upcoming (${stats.registeredEvents})` },
            { id: 'completed', label: `Completed (${stats.completedEvents})` },
            { id: 'cancelled', label: `Cancelled (${stats.cancelledRegistrations})` },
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

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="card h-32 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <TicketCheck className="h-10 w-10 text-lavender-300 mx-auto" />
            <h3 className="mt-3 text-base font-bold text-ink">No registrations in this tab</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Explore upcoming campus events and reserve your spot before deadlines close.
            </p>
            <Link to="/events" className="btn-primary mt-5">
              Browse Events <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((reg) => {
              const ev = reg.event;
              return (
                <div
                  key={reg._id}
                  className="card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-card transition-shadow"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/events/${ev._id}`}
                        className="text-base sm:text-lg font-bold text-ink hover:text-lavender-700 transition-colors"
                      >
                        {ev.title}
                      </Link>
                      <StatusBadge status={reg.status} />
                      {ev.status === 'cancelled' && (
                        <StatusBadge status="cancelled" label="Event Cancelled" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-lavender-500" />
                        {formatDate(ev.date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-lavender-500" />
                        {formatTime(ev.date)}
                        {ev.endTime ? ` - ${ev.endTime}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-lavender-500" />
                        {ev.venue}
                      </span>
                    </div>

                    <p className="text-[11px] text-ink-subtle">
                      Registered on {formatDate(reg.registeredAt)} at {formatTime(reg.registeredAt)}
                      {reg.cancelledAt && ` · Cancelled on ${formatDate(reg.cancelledAt)}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <Link to={`/events/${ev._id}`} className="btn-secondary !py-2 !text-xs">
                      View Event
                    </Link>
                    {reg.canCancel && (
                      <button
                        onClick={() => setSelectedReg(reg)}
                        className="btn-danger !py-2 !text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Seat
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(selectedReg)}
        title="Cancel this registration?"
        message={`Are you sure you want to release your seat for "${selectedReg?.event?.title}"?`}
        confirmLabel="Cancel Registration"
        danger
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setSelectedReg(null)}
      />
    </Layout>
  );
}
