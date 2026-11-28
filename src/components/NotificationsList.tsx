import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../features/notifications/notificationsApi';
import { Button } from './ui/Button';

/** Shared by the customer and vendor apps — the API returns whichever audience the signed-in role belongs to. */
export function NotificationsList({ accent }: { accent: 'pen' | 'turmeric' }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['notifications', 'list'], queryFn: () => notificationsApi.list({ limit: 50 }) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
  const markRead = useMutation({ mutationFn: notificationsApi.markRead, onSuccess: refresh });
  const markAll = useMutation({ mutationFn: notificationsApi.markAllRead, onSuccess: refresh });
  const hasUnread = data?.data.some((n) => !n.isRead);
  const unreadBg = accent === 'turmeric' ? 'bg-turmeric-tint' : 'bg-pen-tint/60';

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-4xl font-bold">{accent === 'pen' ? 'Notifications' : 'Updates'}</h1>
        {hasUnread && (
          <Button variant="outline" className="px-3 py-1.5 text-sm" onClick={() => markAll.mutate()}>
            Mark all read
          </Button>
        )}
      </div>
      {isLoading && <p className="mt-4 text-ink-soft">Loading…</p>}
      {!isLoading && data?.data.length === 0 && <p className="mt-4 text-ink-soft">Nothing yet.</p>}
      <div className="mt-6 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {data?.data.map((n) => (
          <button key={n.id} onClick={() => !n.isRead && markRead.mutate(n.id)} className={`block w-full px-4 py-3 text-left ${n.isRead ? 'text-ink-soft' : unreadBg}`}>
            <div className="flex items-center justify-between gap-3">
              <span className={n.isRead ? '' : 'font-medium text-ink'}>{n.title}</span>
              <span className="text-xs whitespace-nowrap text-ink-soft">{new Date(n.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-sm">{n.message}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
