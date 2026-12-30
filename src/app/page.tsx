import Link from 'next/link';
import { ArrowRight, CalendarDays, ChartNoAxesColumn, Check, NotebookPen, Plus, Sunrise, Target, Flag } from 'lucide-react';
import { listActivePlansOverview } from '@/lib/server/actions/plan';
import { listTodaysTasks } from '@/lib/server/actions/task';
import { weekActivity } from '@/lib/server/actions/checkin';
import { hasReviewForCurrentWeek } from '@/lib/server/actions/review';
import { dayKey, mondayOf, startOfDay } from '@/lib/rules/calendar';
import { PlanCard } from './ui/PlanCard';
import { TodaysTasks } from './ui/TodaysTasks';

const starters = [
  { template: 'daily', icon: Sunrise, tone: 'orange', title: '每日练习', detail: '每天坚持一件小事' },
  { template: 'deadline-quant', icon: Target, tone: 'green', title: '量化目标', detail: '记录每次进展，追踪完成度' },
  { template: 'milestone', icon: Flag, tone: 'blue', title: '里程碑计划', detail: '把大目标拆成几个阶段' },
];

export default async function Home() {
  const now = new Date();
  const [plans, tasks, reviewed, counts] = await Promise.all([
    listActivePlansOverview(now), listTodaysTasks(now), hasReviewForCurrentWeek(now), weekActivity(now),
  ]);
  const monday = mondayOf(now);
  const today = dayKey(now);
  return (
    <main className="shell dashboard">
      <section className="hero">
        <div className="flex items-center gap-2 text-sm font-medium">
          <CalendarDays size={16} />
          {now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
        </div>
        <h1>今日概览</h1>
        <p>{plans.length ? `有 ${plans.length} 个计划进行中，今天还有 ${tasks.length} 项待办。` : '从一个小目标开始，记录每天的进展。'}</p>
        <Link href="/plans/new" className="btn primary"><Plus size={18} />新建计划</Link>
      </section>

      <div className="daily-grid">
        <TodaysTasks
          today={today}
          plans={plans.map(({ id, title }) => ({ id, title }))}
          tasks={tasks.map(({ id, title, recurrence, status, plan }) => ({ id, title, recurrence, status, plan }))}
        />

        <section className="panel week-panel">
          <div className="section-title">
            <h2><ChartNoAxesColumn />本周打卡</h2>
            <span className="muted">共 <b>{counts.reduce((a, b) => a + b, 0)}</b> 次</span>
          </div>
          <ol className="week">
            {counts.map((n, i) => {
              const day = startOfDay(monday, i);
              const label = `${day.toLocaleDateString('zh-CN')} 打卡 ${n} 次`;
              return (
                <li key={i} aria-current={dayKey(day) === today ? 'date' : undefined}
                  title={label} aria-label={label} className={n ? 'checked' : ''}>
                  <small>{'一二三四五六日'[i]}</small>
                  <span>{n ? <Check size={16} /> : day.getDate()}</span>
                </li>
              );
            })}
          </ol>
          <Link className="review-link" href={reviewed ? '/reviews' : '/reviews/new'}>
            <NotebookPen size={17} />{reviewed ? '本周回顾已完成' : '写本周回顾'}<ArrowRight size={16} className="ml-auto" />
          </Link>
        </section>
      </div>

      <section>
        <div className="section-title mb-4">
          <h2>{plans.length ? '进行中的计划' : '从模板开始'}</h2>
          <Link href="/plans" className="text-link">全部计划<ArrowRight size={15} /></Link>
        </div>
        <div className="card-grid">
          {plans.length ? plans.map(p => <PlanCard key={p.id} plan={p} />) :
            starters.map(({ template, icon: Icon, tone, title, detail }) => (
              <Link key={template} href={`/plans/new?template=${template}`} className="panel starter">
                <span className={`tile ${tone}`}><Icon size={23} /></span>
                <div><h3>{title}</h3><p className="muted">{detail}</p></div>
                <Plus size={18} className="ml-auto muted" />
              </Link>
            ))}
        </div>
      </section>
    </main>
  );
}
