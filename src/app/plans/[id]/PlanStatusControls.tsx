'use client';

import { useActionState } from 'react';
import { setPlanStatusAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';

export function PlanStatusControls({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(setPlanStatusAction, {});
  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input type="hidden" name="id" value={id} />
      <button className="btn" name="status" value={status === 'active' ? 'paused' : 'active'} disabled={pending}>
        {status === 'active' ? '暂停' : '恢复'}
      </button>
      {['active', 'paused'].includes(status) && <button className="btn" name="status" value="done" disabled={pending}>标为完成</button>}
      {status !== 'archived' && <button className="btn" name="status" value="archived" disabled={pending}>归档</button>}
      <FormMessage state={state} />
    </form>
  );
}
