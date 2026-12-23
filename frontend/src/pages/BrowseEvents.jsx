import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, Calendar, X } from 'lucide-react';
import Layout from '../components/Layout';
import EventCard from '../components/EventCard';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EVENT_CATEGORIES } from '../utils/format';

export default function BrowseEvents() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState({ upcomingCount: 0, pastCount: 0, categories: [] });
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [date, setDate] = useState('');
  const [timing, setTiming] = useState('upcoming');
  const [openOnly, setOpenOnly] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        timing,
        limit: 50,
      };
      if (search.trim()) params.search = search.trim();
      if (category && category !== 'all') params.category = category;
      if (date) params.date = date;
      if (openOnly) params.status = 'open';

      const { data } = await api.get('/events', { params });
      setEvents(data.data || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load events.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [timing, search, category, date, openOnly, showToast]);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleRegister = async (event) => {
    if (!isAuthenticated) {
      showToast('Please log in as a student to register for events.', 'info');
      navigate('/login', { state: { from: `/events/${event._id}` } });
      return;
    }
    if (user?.role !== 'student') {
      showToast('Only student accounts can register for events.', 'info');
      return;
    }

    setRegisteringId(event._id);
    try {
      const { data } = await api.post(`/events/${event._id}/register`);
      showToast(data.message || `Registered for "${event.title}"!`, 'success');
      fetchEvents();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not register for this event.'), 'error');
    } finally {
      setRegisteringId(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setDate('');
    setOpenOnly(false);
  };

  const categories = Array.from(new Set([...EVENT_CATEGORIES, ...(summary.categories || [])]));
  const hasActiveFilters = Boolean(search || category !== 'all' || date || openOnly);

  return (
    <Layout
      title="Browse Events"
      subtitle="Search campus events by title, category, or date and check live seat availability."
    >
      <div className="space-y-6">
        {/* Timing Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-2xl border border-lavender-200 bg-white p-1 shadow-soft">
            {[
              { id: 'upcoming', label: `Upcoming (${summary.upcomingCount})` },
              { id: 'past', label: `Past Events (${summary.pastCount})` },
              { id: 'all', label: 'All Events' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTiming(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                  timing === tab.id
                    ? 'bg-gradient-to-r from-lavender-600 to-lavender-500 text-white shadow-soft'
                    : 'text-ink-muted hover:text-lavender-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 rounded-full border border-lavender-200 bg-white px-4 py-2 text-xs font-semibold text-ink-muted cursor-pointer hover:border-lavender-300">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="h-4 w-4 rounded border-lavender-300 text-lavender-600 focus:ring-lavender-500"
            />
            Open for registration only
          </label>
        </div>

        {/* Search & Filter Bar */}
        <div className="card p-4 sm:p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, venue, tag, or organizer..."
                className="input-field pl-10"
              />
            </div>

            <div className="md:col-span-3 relative">
              <SlidersHorizontal className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field pl-10"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 relative">
              <Calendar className="h-4 w-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field pl-10"
                aria-label="Filter by date"
              />
            </div>

            <div className="md:col-span-1 flex">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="btn-secondary w-full !px-3 disabled:opacity-40"
                title="Clear filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Event List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-6 h-36 animate-pulse bg-white/80" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="card p-12 text-center">
            <Search className="h-10 w-10 text-lavender-300 mx-auto" />
            <h3 className="mt-3 text-base font-bold text-ink">No matching events found</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Try adjusting your search query, category, or date filter.
            </p>
            {hasActiveFilters && (
              <button onClick={resetFilters} className="btn-secondary mt-4">
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-ink-muted">
              Showing <span className="text-lavender-700">{events.length}</span>{' '}
              {events.length === 1 ? 'event' : 'events'}
            </p>
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                onRegister={user?.role === 'student' || !isAuthenticated ? handleRegister : undefined}
                registeringId={registeringId}
                showManageActions={user?.role === 'organizer' || user?.role === 'admin'}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
