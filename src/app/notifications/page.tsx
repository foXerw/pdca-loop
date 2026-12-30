import Link from 'next/link';
import { listNotifications, notificationItem } from '@/lib/server/actions/notification';
import { MarkReadButton } from './MarkReadButton';

export const metadata = { title: '通知' };

export default async function NotificationsPage() {
  const items = (await listNotifications()).map(notificationItem);
  return (
    <main className="shell narrow stack">
      <div className="section-title"><h1>通知</h1><Link className="text-link" href="/settings">提醒设置 →</Link></div>
      {items.length === 0 && <p className="panel empty">到每日检查时间后，未完成的待办、打卡和回顾会出现在这里。</p>}
      {items.map(n => (
        <article className="panel section-title" key={n.id}>
          <Link href={n.href} className="min-w-0">
            <h3 className={n.read ? 'muted' : ''}>{n.title}</h3><p className="muted">{n.body}</p>
          </Link>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <time className="meta">{n.createdAt.toLocaleDateString('zh-CN')}</time>
            {!n.read && <MarkReadButton id={n.id} />}
          </div>
        </article>
      ))}
    </main>
  );
}
