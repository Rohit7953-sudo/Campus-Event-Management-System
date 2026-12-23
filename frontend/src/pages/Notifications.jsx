import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, AlertTriangle, Info, Clock } from 'lucide-react';
import Layout from '../components/Layout';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate, formatTime } from '../utils/format';

export default function Notifications() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setItems(res.data.data || []))
      .catch((err) => showToast(getErrorMessage(err, 'Failed to load notifications.'), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const iconFor = (type) => {
    if (type === 'success') return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    if (type === 'warning') return <AlertTriangle className="h-5 w-5 text-rose-600" />;
    if (type === 'reminder') return <Clock className="h-5 w-5 text-lavender-600" />;
    return <Info className="h-5 w-5 text-indigo-600" />;
  };

  return (
    <Layout title="Notifications" subtitle="Stay updated on registration confirmations, reminders, and capacity alerts.">
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-20 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell className="h-10 w-10 text-lavender-300 mx-auto" />
          <p className="mt-3 text-base font-bold text-ink">You are all caught up!</p>
          <p className="mt-1 text-sm text-ink-muted">New event updates and reminders will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3 max-w-3xl">
          {items.map((item) => (
            <div key={item.id} className="card p-5 flex items-start gap-4 hover:shadow-card transition-shadow">
              <div className="h-10 w-10 rounded-2xl bg-lavender-50 flex items-center justify-center shrink-0">
                {iconFor(item.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  <span className="text-[11px] font-medium text-ink-subtle">
                    {formatDate(item.createdAt)} · {formatTime(item.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-muted">{item.message}</p>
                {item.eventId && (
                  <Link
                    to={`/events/${item.eventId}`}
                    className="mt-2 inline-block text-xs font-bold text-lavender-700 hover:underline"
                  >
                    View event →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
