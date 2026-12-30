import Link from 'next/link';
import { Plus } from 'lucide-react';
import { listReviews } from '@/lib/server/actions/review';

export const metadata = { title: '回顾' };
const labels: Record<string, string> = { week: '周回顾', month: '月回顾', quarter: '季回顾', custom: '自定义回顾' };

export default async function ReviewsPage() {
  const reviews = await listReviews();
  return (
    <main className="shell narrow stack">
      <div className="section-title">
        <h1>回顾</h1>
        <Link href="/reviews/new" className="btn primary"><Plus size={17} />新建回顾</Link>
      </div>
      {!reviews.length && <p className="panel empty">还没有回顾。写下本周的进展和下周想做的调整。</p>}
      {reviews.map(r => (
        <Link key={r.id} href={`/reviews/${r.id}`} className="panel">
          <div className="section-title flex-wrap">
            <h3>{r.plan?.title ?? '全部计划'} <span className="tag">{labels[r.period]}</span></h3>
            <time className="meta">{r.rangeStart.toLocaleDateString('zh-CN')} 至 {r.rangeEnd.toLocaleDateString('zh-CN')}</time>
          </div>
          {(r.adjustments || r.wentWell || r.blocked) && (
            <p className="muted line-clamp-2 mt-2">{r.adjustments ? '下期调整 · ' + r.adjustments : r.wentWell || r.blocked}</p>
          )}
        </Link>
      ))}
    </main>
  );
}
