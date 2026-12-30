'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { markAllNotificationsReadAction } from '@/app/actions';

type Item = { id: string; title: string; body: string; href: string; read: boolean };

export function NotificationBell({ count, items }: { count: number; items: Item[] }) {
  const [, markRead, pending] = useActionState(markAllNotificationsReadAction, {});
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return (
    <div className="relative" ref={root} onKeyDown={e => {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus(); }
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={button} aria-expanded={open} aria-label="通知" title="通知"
        className="icon-btn relative" onClick={() => setOpen(value => !value)}>
        <Bell size={20} />
        {count > 0 && <span className="badge-count">{count}</span>}
      </button>
      {open && (
        <div className="panel bell-panel">
          <div className="section-title">
            <strong>通知</strong>
            {count > 0 && <form action={markRead}><button className="text-link" disabled={pending}>全部标记已读</button></form>}
          </div>
          {items.length === 0 && <p className="muted my-5 text-center">暂无通知</p>}
          {items.map(item => (
            <Link key={item.id} href={item.href} onClick={() => setOpen(false)} className="block py-2">
              <span className={item.read ? 'muted' : 'font-medium'}>{item.title}</span>
              <div className="muted truncate">{item.body}</div>
            </Link>
          ))}
          <Link href="/notifications" className="text-link mt-3" onClick={() => setOpen(false)}>查看全部通知 →</Link>
        </div>
      )}
    </div>
  );
}
