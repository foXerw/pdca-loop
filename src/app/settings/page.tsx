import { AlarmClock, BellRing } from 'lucide-react';
import { getUserSettings } from '@/lib/server/actions/settings';
import { SettingsForm } from './SettingsForm';
import { PushSettings } from './PushSettings';

export const metadata = { title: '设置' };

export default async function SettingsPage() {
  const settings = await getUserSettings();
  return (
    <main className="shell narrow stack">
      <h1>设置</h1>
      <section className="panel stack">
        <h2><AlarmClock />提醒</h2>
        <p className="muted">以下时间按服务器时区（{Intl.DateTimeFormat().resolvedOptions().timeZone}）计算。</p>
        <SettingsForm {...settings} />
      </section>
      <section className="panel stack">
        <h2><BellRing />浏览器推送</h2>
        {process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
          ? <PushSettings />
          : <p className="muted">此设备可使用站内通知。服务器配置 VAPID 密钥后即可启用浏览器推送。</p>}
      </section>
    </main>
  );
}
