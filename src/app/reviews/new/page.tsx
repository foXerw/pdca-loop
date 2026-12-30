import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listPlans } from '@/lib/server/actions/plan';
import { getReviewPrefill } from '@/lib/server/actions/review';
import { ReviewForm } from './ReviewForm';

export const metadata = { title: '新建回顾' };

export default async function NewReviewPage({ searchParams }: {
  searchParams: Promise<{ period?: string; planId?: string }>;
}) {
  const query = await searchParams;
  const period = query.period === 'month' || query.period === 'quarter' ? query.period : 'week';
  const planId = typeof query.planId === 'string' && query.planId || undefined;
  const plans = await listPlans();
  if (planId && !plans.some(p => p.id === planId)) notFound();
  const { stats, rangeStart, rangeEnd, planTitle } = await getReviewPrefill(period, planId);

  return (
    <main className="shell narrow">
      <Link className="back" href="/reviews">← 回顾列表</Link>
      <div className="stack">
        <h1>新建回顾</h1>
        <section className="panel stack">
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="field flex-1 min-w-24!">周期
              <select name="period" defaultValue={period}>
                <option value="week">本周</option><option value="month">本月</option><option value="quarter">本季</option>
              </select>
            </label>
            <label className="field flex-[2] min-w-32!">范围
              <select name="planId" defaultValue={planId ?? ''}>
                <option value="">全部计划</option>
                {plans.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </label>
            <button className="btn">重新预填</button>
          </form>
          <p className="muted">{planTitle ?? '全部计划'} · {rangeStart.toLocaleDateString('zh-CN')} 至 {rangeEnd.toLocaleDateString('zh-CN')}</p>
          <div className="fields">
            <p>打卡 <strong>{stats.checkInCount}</strong> 次</p>
            <p>任务完成 <strong>{stats.taskDone}/{stats.taskTotal}</strong>（{Math.round(stats.completionRate * 100)}%）</p>
            {planId && <>
              <p>期初进度 {stats.progressBefore.toLocaleString('zh-CN')}</p>
              <p>进度变化 {stats.progressDelta >= 0 ? '+' : ''}{stats.progressDelta.toLocaleString('zh-CN')}</p>
            </>}
          </div>
          <p className="meta">本期新建、到期、完成的任务及活跃循环任务，每项只计一次。{!planId && '选择单个计划可查看数值进展。'}</p>
        </section>
        <ReviewForm period={period} planId={planId} rangeStart={rangeStart.toISOString()} rangeEnd={rangeEnd.toISOString()} />
      </div>
    </main>
  );
}
