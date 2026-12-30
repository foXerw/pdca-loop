import Link from 'next/link';
import { Plus } from 'lucide-react';
import { listPlanOverviews } from '@/lib/server/actions/plan';
import { PlanCard, statusLabels } from '@/app/ui/PlanCard';

export const metadata = { title: '全部计划' };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const selected = typeof status === 'string' && Object.hasOwn(statusLabels, status) ? status : 'all';
  const plans = await listPlanOverviews(new Date());
  const visible = selected === 'all' ? plans : plans.filter(p => p.status === selected);
  return (
    <main className="shell">
      <div className="section-title">
        <h1>全部计划</h1>
        <Link href="/plans/new" className="btn primary"><Plus size={17} />新建计划</Link>
      </div>
      <nav aria-label="计划状态" className="filters">
        {Object.entries({ all: '全部', ...statusLabels }).map(([key, label]) => (
          <Link key={key} href={key === 'all' ? '/plans' : `/plans?status=${key}`}
            aria-current={selected === key ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
      {visible.length ? <div className="card-grid">{visible.map(p => <PlanCard key={p.id} plan={p} />)}</div> :
        <div className="panel empty">暂无{selected === 'all' ? '' : statusLabels[selected]}计划</div>}
    </main>
  );
}
