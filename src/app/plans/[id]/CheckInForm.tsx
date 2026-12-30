'use client';

import { useActionState } from 'react';
import { createCheckInAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';

const moods = [['😊', '开心'], ['😐', '平静'], ['😣', '吃力'], ['🚀', '充满动力']];

export function CheckInForm({ planId, isQuantitative }: { planId: string; isQuantitative: boolean }) {
  const [state, action, pending] = useActionState(createCheckInAction, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="planId" value={planId} />
      {isQuantitative && <label className="field">数值（可选）
        <input name="value" type="number" step="any" inputMode="decimal" placeholder="本次进展数值" />
      </label>}
      <label className="field">备注
        <textarea name="note" rows={2} placeholder="今天做了什么？" />
      </label>
      <fieldset>
        <legend>心情</legend>
        <div className="options">
          {moods.map(([symbol, label]) => (
            <label key={symbol} title={label}>
              <input type="radio" name="mood" value={symbol} aria-label={label} className="sr-only peer" />
              <span className="text-xl peer-focus-visible:outline">{symbol}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormMessage state={state} />
      <button className="btn primary" disabled={pending}>{pending ? '记录中…' : '打卡'}</button>
    </form>
  );
}
