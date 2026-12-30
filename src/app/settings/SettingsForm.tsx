'use client';

import { useActionState } from 'react';
import { updateSettingsAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';
import type { UserSettings } from '@/lib/server/actions/settings';

const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function SettingsForm({ dailyCheckHour, reviewDayOfWeek }: UserSettings) {
  const [state, action, pending] = useActionState(updateSettingsAction, {});
  return (
    <form action={action} className="stack">
      <div className="fields">
        <label className="field">每日检查时间
          <select name="dailyCheckHour" defaultValue={dailyCheckHour}>
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
            ))}
          </select>
        </label>
        <label className="field">周回顾触发日
          <select name="reviewDayOfWeek" defaultValue={reviewDayOfWeek}>
            {days.map((label, i) => <option key={i} value={i}>{label}</option>)}
          </select>
        </label>
      </div>
      <p className="muted">到点检查待办与打卡。从触发日起，本周未写回顾时提醒一次。</p>
      <FormMessage state={state} />
      <button disabled={pending} className="btn primary">{pending ? '保存中…' : '保存设置'}</button>
    </form>
  );
}
