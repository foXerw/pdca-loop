import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getReview } from '@/lib/server/actions/review';
import { TaskForm } from '@/app/ui/TaskForm';
import { dayKey } from '@/lib/rules/calendar';
import { ReviewEditForm } from './ReviewEditForm';

export const metadata = { title: '编辑回顾' };

const PERIOD_LABEL: Record<string, string> = {
  week: '周回顾',
  month: '月回顾',
  quarter: '季回顾',
  custom: '自定义回顾',
};

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const review = await getReview(id);
  if (!review) notFound();

  return (
    <main className="shell narrow">
      <Link
        href="/reviews"
        className="back"
      >
        ← 回顾列表
      </Link>

      <header className="mt-2">
        <div className="flex items-center gap-2 meta">
          <span>{PERIOD_LABEL[review.period] ?? review.period}</span>
          <span>·</span>
          <span>{review.rangeStart.toLocaleDateString('zh-CN')} ~ {review.rangeEnd.toLocaleDateString('zh-CN')}</span>
        </div>
        <h1 className="mt-2">
          {review.plan ? review.plan.title : '全部计划'} 回顾
        </h1>
      </header>

      <div className="mt-4">
        <ReviewEditForm
          id={review.id}
          wentWell={review.wentWell}
          blocked={review.blocked}
          adjustments={review.adjustments}
        />
      </div>
      {review.plan && review.adjustments && (
        <section className="panel mt-4">
          <h2>将下期调整转为任务</h2>
          <p className="muted">根据已保存的调整预填，确认后添加到「{review.plan.title}」。</p>
          <TaskForm key={review.adjustments} planId={review.plan.id} today={dayKey(new Date())} suggestion={review.adjustments} />
          <Link className="text-link mt-4" href={`/plans/${review.plan.id}`}>查看计划 →</Link>
        </section>
      )}
    </main>
  );
}
