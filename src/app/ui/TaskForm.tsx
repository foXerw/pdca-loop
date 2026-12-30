'use client';

import { useActionState, useState } from 'react';
import { createTaskAction } from '@/app/actions';
import { FormMessage } from './FormMessage';

type Props = {
  today: string;
  suggestion?: string;
} & ({ planId: string; plans?: never } | { plans: { id: string; title: string }[]; planId?: never });

export function TaskForm({ planId, plans, today, suggestion }: Props) {
  const [state, action, pending] = useActionState(createTaskAction, {});
  const [recurrence, setRecurrence] = useState('none');
  return (
    <form action={action} className="stack mt-4">
      {plans ? (
        <label className="field">所属计划
          <select name="planId" required>
            {plans.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>
      ) : <input type="hidden" name="planId" value={planId} />}
      <input name="title" required maxLength={200} aria-label="任务标题" placeholder="新任务标题"
        defaultValue={state.message ? '' : suggestion?.slice(0, 200)} />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-28">
          <select name="recurrence" aria-label="循环频率" value={recurrence} onChange={e => setRecurrence(e.target.value)}>
            <option value="none">不重复</option>
            <option value="daily">每天</option>
            <option value="weekly">每周</option>
          </select>
        </div>
        {recurrence === 'none' && <div className="flex-[2] min-w-40">
          <input aria-label="任务到期日" type="date" name="dueAt" defaultValue={today} />
        </div>}
        <button disabled={pending} className="btn primary">{pending ? '添加中…' : '添加任务'}</button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
