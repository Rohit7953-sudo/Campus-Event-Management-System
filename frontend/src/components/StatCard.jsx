export default function StatCard({ label, value, icon: Icon, hint, tone = 'lavender' }) {
  const tones = {
    lavender: 'bg-gradient-to-br from-lavender-600 to-lavender-500 text-white shadow-soft',
    violet: 'bg-gradient-to-br from-purple-600 to-fuchsia-500 text-white shadow-soft',
    indigo: 'bg-gradient-to-br from-indigo-600 to-lavender-500 text-white shadow-soft',
    soft: 'bg-lavender-100 text-lavender-700',
  };

  return (
    <div className="card p-5 flex items-center justify-between gap-4 hover:shadow-card transition-shadow duration-200">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle truncate">{label}</p>
        <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">{value}</p>
        {hint && <p className="mt-1 text-xs font-medium text-ink-muted truncate">{hint}</p>}
      </div>
      <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 ${tones[tone] || tones.lavender}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}
