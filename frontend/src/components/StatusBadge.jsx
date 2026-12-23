export default function StatusBadge({ status, label }) {
  const configs = {
    open: {
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      text: label || 'Open',
    },
    registered: {
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      text: label || 'Registered',
    },
    confirmed: {
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      text: label || 'Confirmed',
    },
    full: {
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      text: label || 'Full',
    },
    cancelled: {
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      text: label || 'Cancelled',
    },
    deadline_passed: {
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      text: label || 'Deadline Passed',
    },
    completed: {
      classes: 'bg-lavender-100 text-lavender-700 border-lavender-200',
      dot: 'bg-lavender-500',
      text: label || 'Completed',
    },
    student: {
      classes: 'bg-lavender-100 text-lavender-700 border-lavender-200',
      dot: 'bg-lavender-500',
      text: label || 'Student',
    },
    organizer: {
      classes: 'bg-purple-100 text-purple-700 border-purple-200',
      dot: 'bg-purple-500',
      text: label || 'Organizer',
    },
    admin: {
      classes: 'bg-indigo-100 text-indigo-700 border-indigo-200',
      dot: 'bg-indigo-600',
      text: label || 'Admin',
    },
  };

  const cfg = configs[status] || {
    classes: 'bg-lavender-50 text-lavender-700 border-lavender-200',
    dot: 'bg-lavender-400',
    text: label || status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.text}
    </span>
  );
}
