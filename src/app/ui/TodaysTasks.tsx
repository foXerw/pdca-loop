'use client';

import { useState } from 'react';
import { CircleCheckBig, ListTodo, Plus, X } from 'lucide-react';
import { TaskRow } from './TaskRow';
import { TaskForm } from './TaskForm';

type PlanLink = { id: string; title: string };
type TaskItem = { id: string; title: string; status: string; recurrence: string; plan: PlanLink };

export function TodaysTasks({ tasks, plans, today }: { tasks: TaskItem[]; plans: PlanLink[]; today: string }) {
  const [adding, setAdding] = useState(false);
  return (
    <section className="panel todo-panel">
      <div className="section-title">
        <h2><ListTodo />今日待办<span className="number">{tasks.length}</span></h2>
        {plans.length > 0 && (
          <button type="button" className="text-link" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            {adding ? <><X size={16} />收起</> : <><Plus size={16} />添加待办</>}
          </button>
        )}
      </div>
      {adding && <TaskForm plans={plans} today={today} />}
      {!!tasks.length && (
        <ul className="task-list">
          {tasks.map(task => <TaskRow key={task.id} task={task} plan={task.plan} />)}
        </ul>
      )}
      {!tasks.length && !adding && (
        <div className="empty-tasks">
          <span><CircleCheckBig size={27} /></span>
          <strong>今天没有待办</strong>
          <p className="muted">设为今天到期或循环的任务会出现在这里</p>
        </div>
      )}
    </section>
  );
}
