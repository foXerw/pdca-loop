import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Settings2 } from 'lucide-react';
import './globals.css';
import { Navigation } from './ui/Navigation';
import { NotificationBell } from './ui/NotificationBell';
import { ServiceWorkerRegister } from './ui/ServiceWorkerRegister';
import { listNotifications, notificationItem, unreadNotificationCount } from '@/lib/server/actions/notification';

export const metadata: Metadata = {
  title: { default: '今日概览 · PDCA Loop', template: '%s · PDCA Loop' },
  description: '管理个人计划、记录进展，定期回顾和调整。',
  manifest: '/manifest.webmanifest',
  appleWebApp: { title: 'PDCA Loop', capable: true },
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
};

export const viewport: Viewport = { themeColor: '#146653', width: 'device-width', initialScale: 1 };
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [count, notifications] = await Promise.all([unreadNotificationCount(), listNotifications(5)]);
  return (
    <html lang="zh-CN">
      <body>
        <ServiceWorkerRegister />
        <header className="topbar">
          <div className="shell topbar-inner">
            <Link href="/" className="brand" aria-label="PDCA Loop 首页">
              <span className="brand-mark" />PDCA Loop
            </Link>
            <Navigation />
            <div className="tools">
              <NotificationBell count={count} items={notifications.map(notificationItem)} />
              <Link href="/settings" className="icon-btn" aria-label="设置" title="设置"><Settings2 size={20} /></Link>
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
