import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, Timer, CheckCircle2, Settings, ArrowRight } from 'lucide-react';
import { formatDate, formatTime, getCountdown, getInitials, getCategoryGradient } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function EventCard({ event, onRegister, registeringId, showManageActions = false }) {
  const isRegistering = registeringId === event._id;
  const countdown = event.isPast ? 'Ended' : getCountdown(event.date);

  return (
    <article className="card p-5 sm:p-6 hover:shadow-card hover:border-lavender-300 transition-all duration-200 group">
      <div className="flex flex-col lg:flex-row lg:items-start gap-5">
        {/* Left monogram avatar */}
        <div
          className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${getCategoryGradient(event.category)} text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-soft`}
        >
          {getInitials(event.category || event.title)}
        </div>

        {/* Main details */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/events/${event._id}`}
              className="text-base sm:text-lg font-bold text-ink group-hover:text-lavender-700 transition-colors"
            >
              {event.title}
            </Link>
            <StatusBadge status={event.registrationStatus} />
          </div>

          <p className="mt-1.5 text-sm text-ink-muted line-clamp-2 leading-relaxed">{event.description}</p>

          {/* Meta row */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-lavender-500" />
              {formatDate(event.date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-lavender-500" />
              {formatTime(event.date)}
              {event.endTime ? ` - ${event.endTime}` : ''}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-lavender-500" />
              {event.venue}
            </span>
          </div>

          {/* Category / Level / Tags */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-lavender-100 px-2.5 py-0.5 text-[11px] font-semibold text-lavender-700">
              {event.category}
            </span>
            <span className="rounded-full bg-purple-50 border border-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
              {event.level || 'All Levels'}
            </span>
            {event.learningHours > 0 && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                {event.learningHours}h
              </span>
            )}
            {(event.tags || []).slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-lavender-50 border border-lavender-200/80 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right stats & action */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0 lg:min-w-[190px] pt-2 lg:pt-0 border-t lg:border-t-0 border-lavender-100">
          <div className="flex flex-col lg:items-end gap-1.5 w-full">
            <div className="flex items-center gap-3 text-xs font-semibold text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-lavender-500" />
                {event.registeredCount}/{event.maxCapacity}
              </span>
              <span className="inline-flex items-center gap-1 text-lavender-700">
                <Timer className="h-3.5 w-3.5" />
                {countdown}
              </span>
            </div>

            <div className="w-full max-w-[150px] h-1.5 rounded-full bg-lavender-100 overflow-hidden">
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

            <p className="text-[11px] text-ink-subtle truncate max-w-[190px]">
              by <span className="font-semibold text-ink-muted">{event.organizerName || event.createdBy?.name || 'Campus Team'}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showManageActions && event.canManage ? (
              <Link to={`/organizer/events/${event._id}/attendees`} className="btn-secondary !py-2 !px-3.5 !text-xs">
                <Settings className="h-3.5 w-3.5" />
                Manage
              </Link>
            ) : event.isRegistered ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Registered
              </span>
            ) : onRegister && event.canRegister ? (
              <button
                onClick={() => onRegister(event)}
                disabled={isRegistering}
                className="btn-primary !py-2 !px-4 !text-xs"
              >
                {isRegistering ? 'Registering...' : 'Register Now'}
              </button>
            ) : (
              <Link to={`/events/${event._id}`} className="btn-secondary !py-2 !px-3.5 !text-xs">
                Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
