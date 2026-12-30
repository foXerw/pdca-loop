'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Check, Repeat2 } from 'lucide-react';
import { toggleTaskAction } from '@/app/actions';
import { FormMessage } from './FormMessage';

type Item = { id: string; title: string; status: string; recurrence: string };

export function TaskRow({ task, plan, date }: {
  task: Item; plan?: { id: string; title: string }; date?: string;
}) {
  const [state, action, pending] = useActionState(toggleTaskAction, {});
  const done = task.status === 'done';
  return (
    <li>
      <form action={action} className="task-row">
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="status" value={done ? 'todo' : 'done'} />
        <button disabled={pending} className="task-check" aria-pressed={done}
          aria-label={`${done ? '撤销完成' : '完成任务'} ${task.title}`}>
          <span>{done && <Check size={14} />}</span>
        </button>
        <span className={done ? 'line-through muted' : ''}>{task.title}</span>
        {task.recurrence !== 'none' && (
          <span className="meta inline-flex items-center gap-1 whitespace-nowrap">
            <Repeat2 size={14} />{task.recurrence === 'daily' ? '每天' : task.recurrence === 'weekly' ? '每周' : '自定义'}
          </span>
        )}
        {plan && <Link href={`/plans/${plan.id}`} className="tag ml-auto truncate max-w-[35%]">{plan.title}</Link>}
        {date && <time className="meta ml-auto whitespace-nowrap">{date}</time>}
      </form>
      <FormMessage state={state} />
    </li>
  );
}
