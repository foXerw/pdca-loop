'use client';

import { useActionState } from 'react';
import { setMilestoneStatusAction, deleteMilestoneAction } from '@/app/actions';
import { FormMessage } from '@/app/ui/FormMessage';

export type MilestoneWithStatus = {
  id: string; title: string; dateLabel: string; status: string;
  targetValue: number | null; derived: 'todo' | 'done' | 'overdue';
};

const labels = { todo: '待办', done: '已完成', overdue: '已逾期' };

export function MilestoneRow({ milestone: m }: { milestone: MilestoneWithStatus }) {
  const [state, update, busy] = useActionState(setMilestoneStatusAction, {});
  const [result, remove, deleting] = useActionState(deleteMilestoneAction, {});
  return (
    <li>
      <div className="section-title flex-wrap">
        <div>
          <span className={m.derived === 'overdue' ? 'error' : 'tag'}>{labels[m.derived]}</span> {m.title}
          <p className="meta">{m.dateLabel}{m.targetValue !== null && ` · 目标 ${m.targetValue}`}</p>
        </div>
        <div className="flex items-center gap-4">
          {(m.derived !== 'done' || m.status === 'done') && (
            <form action={update}>
              <input type="hidden" name="id" value={m.id} />
              <button className="text-link" name="status" value={m.status === 'done' ? 'todo' : 'done'} disabled={busy}>
                {m.status === 'done' ? '撤销' : '完成'}
              </button>
            </form>
          )}
          <form action={remove} onSubmit={e => { if (!confirm('确定删除这个里程碑？')) e.preventDefault(); }}>
            <input type="hidden" name="id" value={m.id} />
            <button className="danger" disabled={deleting}>删除</button>
          </form>
        </div>
      </div>
      <FormMessage state={state} /><FormMessage state={result} />
    </li>
  );
}
