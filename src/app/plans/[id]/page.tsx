import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Flag, ListTodo, PenLine, History } from 'lucide-react';
import { getPlan } from '@/lib/server/actions/plan';
import { listTasksByPlan } from '@/lib/server/actions/task';
import { listCheckIns, getPlanProgress } from '@/lib/server/actions/checkin';
import { listMilestonesByPlan } from '@/lib/server/actions/milestone';
import { milestoneStatus, projectedFinishDate } from '@/lib/rules/progress';
import { dayKey } from '@/lib/rules/calendar';
import { PlanMetrics, statusLabels } from '@/app/ui/PlanCard';
import { TaskRow } from '@/app/ui/TaskRow';
import { TaskForm } from '@/app/ui/TaskForm';
import { CheckInForm } from './CheckInForm';
import { PlanStatusControls } from './PlanStatusControls';
import { PlanForm } from '../new/PlanForm';
import { MilestoneList } from './MilestoneList';

export const metadata = { title: '计划详情' };

export default async function PlanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) notFound();
  const now = new Date();
  const [tasks, checkIns, metrics, milestones] = await Promise.all([
    listTasksByPlan(id, now), listCheckIns(id, 10), getPlanProgress(id, now), listMilestonesByPlan(id),
  ]);
  const remaining = Math.max(0, (plan.targetValue ?? 0) - metrics.progress);
  const projected = remaining && plan.targetValue
    ? projectedFinishDate(metrics.progress, plan.targetValue, plan.startAt, now) : null;

  return (
    <main className="shell">
      <Link href="/plans" className="back">← 全部计划</Link>
      <section className="panel mb-5">
        <div className="section-title flex-wrap">
          <div className="flex flex-wrap items-center gap-3">
            <h1>{plan.title}</h1><span className="tag">{statusLabels[plan.status]}</span>
          </div>
          <Link className="text-link" href={`/reviews/new?planId=${id}`}>写回顾 →</Link>
        </div>
        {plan.description && <p className="muted whitespace-pre-wrap mt-2">{plan.description}</p>}
        <PlanMetrics plan={{ ...plan, ...metrics }} />
        {plan.targetValue != null && (
          <p className="meta">剩余 {remaining.toLocaleString('zh-CN')} {plan.targetUnit}
            {projected && ` · 按当前速率预计 ${projected.toLocaleDateString('zh-CN')} 达成`}</p>
        )}
      </section>

      <div className="detail-grid">
        <div className="stack">
          <section className="panel">
            <h2><ListTodo />任务<span className="number">{tasks.filter(t => t.status === 'done').length}/{tasks.length}</span></h2>
            <ul className="task-list">
              {tasks.map(({ id, title, status, recurrence, dueAt }) => (
                <TaskRow key={id} task={{ id, title, status, recurrence }} date={dueAt?.toLocaleDateString('zh-CN')} />
              ))}
            </ul>
            <TaskForm planId={id} today={dayKey(now)} />
          </section>
          <section className="panel stack">
            <h2><Flag />里程碑</h2>
            <MilestoneList planId={id} milestones={milestones.map(m => ({
              ...m, derived: milestoneStatus(m, metrics.progress, now), dateLabel: m.targetDate.toLocaleDateString('zh-CN'),
            }))} />
          </section>
          <section className="panel stack">
            <h2>调整计划</h2>
            <PlanStatusControls id={id} status={plan.status} />
            <details>
              <summary className="text-link mb-3">编辑计划</summary>
              <PlanForm plan={{ ...plan, dueAt: plan.dueAt ? dayKey(plan.dueAt) : '' }} />
            </details>
          </section>
        </div>
        <div className="stack">
          <section className="panel stack">
            <h2><PenLine />打卡</h2>
            <CheckInForm planId={id} isQuantitative={plan.targetValue != null} />
          </section>
          <section className="panel stack">
            <h2><History />最近打卡</h2>
            {!checkIns.length && <p className="muted">打卡后，在这里查看最近 10 条记录。</p>}
            {checkIns.map(c => (
              <article key={c.id}>
                <div className="flex justify-between items-center gap-2">
                  <strong>{c.mood} {c.value != null ? `${c.value >= 0 ? '+' : ''}${c.value} ${plan.targetUnit ?? ''}` : '已打卡'}</strong>
                  <time className="meta">{c.occurredAt.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                </div>
                {c.note && <p className="muted whitespace-pre-wrap">{c.note}</p>}
              </article>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
