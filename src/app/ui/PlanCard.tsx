import Link from 'next/link';
import { ArrowUpRight, CalendarDays, CalendarRange, Flag, Target, Sunrise, Check } from 'lucide-react';
import type { PlanOverview } from '@/lib/server/actions/plan';
import { planKind } from '@/lib/rules/kind';
import { ProgressBar } from './ProgressBar';

export const statusLabels: Record<string, string> = {
  active: '进行中', paused: '已暂停', done: '已完成', archived: '已归档',
};

export function PlanMetrics({ plan }: { plan: PlanOverview }) {
  const kind = planKind(plan);
  const weekly = kind.cadence === 'weekly';
  const unit = plan.targetUnit ? ' ' + plan.targetUnit : '';
  return (
    <div className="metrics">
      {kind.isQuantitative && (
        <div>
          <div className="metric-value">{plan.progress.toLocaleString('zh-CN')}{unit} / {plan.targetValue?.toLocaleString('zh-CN')}{unit}</div>
          <ProgressBar value={plan.progress} target={plan.targetValue} />
        </div>
      )}
      {kind.isRecurring && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {weekly && <span>本周 {plan.thisPeriodCount ?? 0}/{plan.cadenceTimes ?? 1} 次</span>}
          <span>连续 {plan.streak.current} {weekly ? '周' : '天'}</span>
          <span className="muted">最长 {plan.streak.longest} {weekly ? '周' : '天'}</span>
        </div>
      )}
      {plan.dueAt && <span className="meta inline-flex items-center gap-1"><CalendarDays size={14} />截止 {plan.dueAt.toLocaleDateString('zh-CN')}</span>}
      {!kind.isRecurring && !kind.isQuantitative && !kind.hasDeadline && <span className="muted">按任务与里程碑推进</span>}
    </div>
  );
}

export function PlanCard({ plan }: { plan: PlanOverview }) {
  const { cadence, isQuantitative } = planKind(plan);
  const Icon = isQuantitative ? Target : cadence === 'daily' ? Sunrise : cadence === 'weekly' ? CalendarRange : Flag;
  const tone = isQuantitative ? 'green' : cadence === 'daily' ? 'orange' : 'blue';
  return (
    <Link href={`/plans/${plan.id}`} className="panel plan-card">
      <div className="flex items-center gap-3">
        <span className={`tile ${tone}`}><Icon size={21} /></span>
        <h3 className="truncate">{plan.title}</h3>
        <ArrowUpRight size={17} className="ml-auto shrink-0 muted" />
      </div>
      <PlanMetrics plan={plan} />
      <div className="flex items-center gap-2 mt-auto pt-3">
        <span className="tag">{statusLabels[plan.status]}</span>
        {plan.checkedToday && <span className="meta inline-flex items-center gap-1"><Check size={14} />今日已打卡</span>}
      </div>
    </Link>
  );
}
