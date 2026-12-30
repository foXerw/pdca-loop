'use client';

import { useActionState } from 'react';
import { createMilestoneAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';
import { MilestoneRow, type MilestoneWithStatus } from './MilestoneRow';

export function MilestoneList({ planId, milestones }: { planId: string; milestones: MilestoneWithStatus[] }) {
  const [state, action, pending] = useActionState(createMilestoneAction, {});
  return (
    <>
      {!!milestones.length && <ol className="stack">
        {milestones.map(m => <MilestoneRow key={m.id} milestone={m} />)}
      </ol>}
      <form action={action} className="stack">
        <input type="hidden" name="planId" value={planId} />
        <input name="title" required maxLength={200} aria-label="里程碑标题" placeholder="里程碑标题" />
        <div className="fields">
          <label className="field">目标日期<input type="date" name="targetDate" required /></label>
          <label className="field">目标值（可选）<input type="number" name="targetValue" inputMode="decimal" min="0" step="any" /></label>
        </div>
        <button className="btn" disabled={pending}>添加里程碑</button>
        <FormMessage state={state} />
      </form>
    </>
  );
}
