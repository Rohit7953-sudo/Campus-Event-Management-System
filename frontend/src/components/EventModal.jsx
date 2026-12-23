import { useEffect, useState } from 'react';
import { X, Calendar, Users, Sparkles } from 'lucide-react';
import { EVENT_CATEGORIES, EVENT_LEVELS, formatDateTimeInput } from '../utils/format';

function defaultFutureDate(days, hours = 10) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, 0, 0, 0);
  return formatDateTimeInput(d);
}

export default function EventModal({
  isOpen,
  onClose,
  onSubmit,
  initialEvent = null,
  organizers = [],
  isAdmin = false,
  submitting = false,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technology',
    level: 'All Levels',
    tags: '',
    venue: '',
    date: defaultFutureDate(7, 10),
    endTime: '4:00 PM',
    registrationDeadline: defaultFutureDate(5, 18),
    maxCapacity: 50,
    learningHours: 2,
    organizerName: '',
    featured: false,
    authorizedOrganizers: [],
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    if (initialEvent) {
      setForm({
        title: initialEvent.title || '',
        description: initialEvent.description || '',
        category: initialEvent.category || 'Technology',
        level: initialEvent.level || 'All Levels',
        tags: Array.isArray(initialEvent.tags) ? initialEvent.tags.join(', ') : '',
        venue: initialEvent.venue || '',
        date: formatDateTimeInput(initialEvent.date),
        endTime: initialEvent.endTime || '',
        registrationDeadline: formatDateTimeInput(initialEvent.registrationDeadline),
        maxCapacity: initialEvent.maxCapacity || 50,
        learningHours: initialEvent.learningHours ?? 2,
        organizerName: initialEvent.organizerName || '',
        featured: Boolean(initialEvent.featured),
        authorizedOrganizers: (initialEvent.authorizedOrganizers || []).map((o) =>
          typeof o === 'string' ? o : o._id
        ),
      });
    } else {
      setForm({
        title: '',
        description: '',
        category: 'Technology',
        level: 'All Levels',
        tags: '',
        venue: '',
        date: defaultFutureDate(7, 10),
        endTime: '4:00 PM',
        registrationDeadline: defaultFutureDate(5, 18),
        maxCapacity: 50,
        learningHours: 2,
        organizerName: '',
        featured: false,
        authorizedOrganizers: [],
      });
    }
  }, [isOpen, initialEvent]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const toggleOrganizer = (id) => {
    setForm((prev) => {
      const exists = prev.authorizedOrganizers.includes(id);
      return {
        ...prev,
        authorizedOrganizers: exists
          ? prev.authorizedOrganizers.filter((item) => item !== id)
          : [...prev.authorizedOrganizers, id],
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    const eventDate = new Date(form.date);
    const deadlineDate = new Date(form.registrationDeadline);

    if (Number.isNaN(eventDate.getTime()) || Number.isNaN(deadlineDate.getTime())) {
      setFormError('Please provide valid dates for both event date and registration deadline.');
      return;
    }
    if (deadlineDate > eventDate) {
      setFormError('Registration deadline cannot be after the event date.');
      return;
    }
    if (Number(form.maxCapacity) < 1) {
      setFormError('Maximum capacity must be at least 1.');
      return;
    }
    if (initialEvent && Number(form.maxCapacity) < initialEvent.registeredCount) {
      setFormError(
        `Capacity cannot be less than current registered students (${initialEvent.registeredCount}).`
      );
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      level: form.level,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      venue: form.venue.trim(),
      date: eventDate.toISOString(),
      endTime: form.endTime.trim(),
      registrationDeadline: deadlineDate.toISOString(),
      maxCapacity: Number(form.maxCapacity),
      learningHours: Number(form.learningHours) || 0,
      organizerName: form.organizerName.trim(),
    };

    if (isAdmin) {
      payload.featured = form.featured;
      payload.authorizedOrganizers = form.authorizedOrganizers;
    }

    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-lavender-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-lavender-100 bg-white/95 backdrop-blur px-6 py-4 rounded-t-3xl">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-lavender-100 text-lavender-700 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink">
                {initialEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
              <p className="text-xs text-ink-muted">
                {initialEvent
                  ? 'Update event schedule, venue, capacity, or organizer permissions.'
                  : 'Publish a campus event for students to discover and register.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-ink-subtle hover:bg-lavender-50 hover:text-ink transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">Event Title *</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              minLength={3}
              maxLength={150}
              placeholder="e.g., Full-Stack Web Development Workshop"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">Description *</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              minLength={10}
              rows={3}
              placeholder="Describe what students will learn, experience, or bring to this event..."
              className="input-field resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Category *</label>
              <select name="category" value={form.category} onChange={handleChange} className="input-field">
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Skill Level</label>
              <select name="level" value={form.level} onChange={handleChange} className="input-field">
                {EVENT_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Venue *</label>
              <input
                name="venue"
                value={form.venue}
                onChange={handleChange}
                required
                placeholder="e.g., Tech Lab A, Main Auditorium"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Organizer Display Name</label>
              <input
                name="organizerName"
                value={form.organizerName}
                onChange={handleChange}
                placeholder="e.g., Dr. Sarah Johnson / Cultural Club"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-lavender-50/70 p-4 border border-lavender-100">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-lavender-800 mb-1.5">
                <Calendar className="h-3.5 w-3.5" /> Event Date & Time *
              </label>
              <input
                type="datetime-local"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-lavender-800 mb-1.5">
                End Time Label
              </label>
              <input
                name="endTime"
                value={form.endTime}
                onChange={handleChange}
                placeholder="e.g., 4:00 PM"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-lavender-800 mb-1.5">
                Registration Deadline *
              </label>
              <input
                type="datetime-local"
                name="registrationDeadline"
                value={form.registrationDeadline}
                onChange={handleChange}
                required
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="flex items-center gap-1 text-xs font-semibold text-ink-muted mb-1.5">
                <Users className="h-3.5 w-3.5 text-lavender-500" /> Max Capacity *
              </label>
              <input
                type="number"
                name="maxCapacity"
                value={form.maxCapacity}
                onChange={handleChange}
                min={initialEvent ? Math.max(1, initialEvent.registeredCount) : 1}
                required
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">Learning Hours</label>
              <input
                type="number"
                step="0.5"
                min="0"
                name="learningHours"
                value={form.learningHours}
                onChange={handleChange}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Tags (comma separated)
              </label>
              <input
                name="tags"
                value={form.tags}
                onChange={handleChange}
                placeholder="AI, Web3, Workshop"
                className="input-field"
              />
            </div>
          </div>

          {isAdmin && (
            <div className="space-y-3 rounded-2xl border border-lavender-200 bg-lavender-50/50 p-4">
              <label className="flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  name="featured"
                  checked={form.featured}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-lavender-300 text-lavender-600 focus:ring-lavender-500"
                />
                Feature this event on the Student Dashboard
              </label>

              {organizers.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-ink-muted mb-2">
                    Authorized Organizers (can edit, cancel & view attendees for this event)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {organizers.map((org) => {
                      const selected = form.authorizedOrganizers.includes(org._id);
                      return (
                        <button
                          type="button"
                          key={org._id}
                          onClick={() => toggleOrganizer(org._id)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                            selected
                              ? 'border-lavender-600 bg-lavender-600 text-white'
                              : 'border-lavender-200 bg-white text-ink-muted hover:border-lavender-400'
                          }`}
                        >
                          {org.name} ({org.role})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-lavender-100">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : initialEvent ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
