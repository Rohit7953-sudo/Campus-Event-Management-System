import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Award,
  Clock,
  BadgeCheck,
  Zap,
  Sparkles,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import EventCard from '../components/EventCard';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function StudentDashboard() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    registeredEvents: 0,
    completedEvents: 0,
    learningHours: 0,
    certificates: 0,
  });
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [eventsRes, regsRes] = await Promise.all([
        api.get('/events', { params: { timing: 'upcoming', limit: 6 } }),
        api.get('/registrations/my'),
      ]);
      setEvents(eventsRes.data.data || []);
      setUpcomingCount(eventsRes.data.summary?.upcomingCount || 0);
      if (regsRes.data.stats) setStats(regsRes.data.stats);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load dashboard data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRegister = async (event) => {
    setRegisteringId(event._id);
    try {
      const { data } = await api.post(`/events/${event._id}/register`);
      showToast(data.message || `Registered for ${event.title}!`, 'success');
      await loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not complete registration.'), 'error');
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <Layout title="Student Dashboard">
      <div className="space-y-6">
        {/* Stat cards matching PDF layout in Lavender & White */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Registered Events"
            value={stats.registeredEvents}
            icon={CalendarCheck}
            tone="lavender"
            hint="Upcoming confirmed seats"
          />
          <StatCard
            label="Completed Events"
            value={stats.completedEvents}
            icon={Award}
            tone="indigo"
            hint="Past attended sessions"
          />
          <StatCard
            label="Learning Hours"
            value={`${stats.learningHours}h`}
            icon={Clock}
            tone="violet"
            hint="Total session duration"
          />
          <StatCard
            label="Certificates"
            value={stats.certificates}
            icon={BadgeCheck}
            tone="soft"
            hint="Earned from completed events"
          />
        </div>

        {/* Hero banner */}
        <section className="hero-lavender relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-card">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10" />
          <div className="absolute right-24 -bottom-16 h-40 w-40 rounded-full bg-white/10" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
                Discover Amazing Events! <Sparkles className="h-6 w-6 text-lavender-200" />
              </h2>
              <p className="mt-2 text-sm text-lavender-100 leading-relaxed">
                Expand your knowledge, build lasting campus connections, and reserve seats before deadlines close.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                  {upcomingCount} Upcoming Events
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                  Live Seat Tracking
                </span>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-lavender-700 hover:bg-lavender-50 transition-colors"
                >
                  Explore All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="hidden md:flex h-20 w-20 rounded-full bg-white/15 backdrop-blur items-center justify-center shrink-0">
              <Zap className="h-9 w-9 text-white" />
            </div>
          </div>
        </section>

        {/* Featured Events */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-lavender-600" />
              <h2 className="text-lg font-extrabold text-ink">Featured & Upcoming Events</h2>
            </div>
            <Link
              to="/events"
              className="text-xs font-bold text-lavender-700 hover:text-lavender-800 inline-flex items-center gap-1"
            >
              View all events <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card p-6 h-36 animate-pulse bg-white/80" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="card p-12 text-center">
              <Calendar className="h-10 w-10 text-lavender-300 mx-auto" />
              <p className="mt-3 text-base font-bold text-ink">No upcoming events yet</p>
              <p className="mt-1 text-sm text-ink-muted">Check back soon for new campus activities.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  onRegister={handleRegister}
                  registeringId={registeringId}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
