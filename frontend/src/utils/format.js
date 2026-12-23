export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateTimeInput(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getCountdown(dateStr) {
  const diff = new Date(dateStr).getTime() - Date.now();
  if (diff <= 0) return 'Ended';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m left`;
}

export function getInitials(text = '') {
  const clean = text.trim();
  if (!clean) return 'EV';
  const words = clean.split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getCategoryGradient(category = '') {
  const key = category.toLowerCase();
  if (key.includes('tech') || key.includes('hack')) return 'from-lavender-600 to-indigo-500';
  if (key.includes('cultur') || key.includes('art')) return 'from-purple-500 to-fuchsia-400';
  if (key.includes('work')) return 'from-violet-600 to-lavender-400';
  if (key.includes('semi')) return 'from-indigo-500 to-lavender-500';
  if (key.includes('sport')) return 'from-fuchsia-500 to-purple-500';
  return 'from-lavender-600 to-lavender-400';
}

export const EVENT_CATEGORIES = [
  'Technology',
  'Cultural',
  'Workshop',
  'Seminar',
  'Hackathon',
  'Sports',
  'Career',
  'Arts',
  'Club',
];

export const EVENT_LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
