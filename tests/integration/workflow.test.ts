import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTestDb } from '../setup-db';
import { prisma } from '@/lib/db';
import { createPlan, setPlanStatus, listActivePlansOverview, getPlan } from '@/lib/server/actions/plan';
import { createCheckIn, getPlanProgress } from '@/lib/server/actions/checkin';
import { createTask, completeTask, listTasksByPlan, listTodaysTasks } from '@/lib/server/actions/task';
import { createReview, getReviewPrefill, hasReviewForCurrentWeek } from '@/lib/server/actions/review';
import { runReminderScan } from '@/lib/server/actions/reminder';
import { updateUserSettings } from '@/lib/server/actions/settings';
import { createPlanAction, updatePlanAction, createTaskAction, updateSettingsAction } from '@/app/actions';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('web-push', () => ({ default: { setVapidDetails: vi.fn(), sendNotification: vi.fn() } }));

const monday = new Date(2026, 6, 6, 21);
const tuesday = new Date(2026, 6, 7, 21);
const sunday = new Date(2026, 6, 12, 21);
const nextWeek = new Date(2026, 6, 13, 21);
beforeEach(resetTestDb);

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe('任务与回顾', () => {
  it('每天和每周分别重置，重复点击完成不会撤销，历史完成记录保留', async () => {
    const plan = await createPlan({ title: '学习' });
    const daily = await createTask({ planId: plan.id, title: '复习', recurrence: 'daily' });
    const weekly = await createTask({ planId: plan.id, title: '整理', recurrence: 'weekly' });
    await completeTask(weekly.id, monday, 'done');
    await completeTask(daily.id, monday, 'done');
    await completeTask(daily.id, monday, 'done');
    expect(await listTodaysTasks(monday)).toHaveLength(0);
    expect((await listTodaysTasks(tuesday)).map(t => t.id)).toEqual([daily.id]);
    expect((await listTasksByPlan(plan.id, tuesday)).find(t => t.id === daily.id)?.status).toBe('todo');
    expect((await completeTask(daily.id, tuesday)).status).toBe('done');
    expect((await completeTask(daily.id, tuesday)).status).toBe('todo');
    expect(await listTodaysTasks(nextWeek)).toHaveLength(2);
    expect((await listTasksByPlan(plan.id, monday)).every(t => t.status === 'done')).toBe(true);
  });

  it('只展示活跃计划的到期及循环任务', async () => {
    const plan = await createPlan({ title: '出行' });
    await createTask({ planId: plan.id, title: '买票', recurrence: 'weekly' });
    await setPlanStatus(plan.id, 'paused');
    expect(await listTodaysTasks()).toHaveLength(0);
  });

  it('下周的回顾不会让本周被标为已写', async () => {
    await createReview({ period: 'week', rangeStart: nextWeek, rangeEnd: nextWeek });
    expect(await hasReviewForCurrentWeek(tuesday)).toBe(false);
  });

  it('按周期统计任务，排除之前已结束的任务', async () => {
    const plan = await createPlan({ title: '旧计划' });
    await prisma.task.create({ data: { planId: plan.id, userId: plan.userId,
      title: '之前完成', status: 'done', createdAt: new Date(2020, 0, 1) } });
    expect((await getReviewPrefill('week', plan.id)).stats.taskTotal).toBe(0);
  });

  it('回顾仅从设置的触发日起提醒，同一周的并发和跨日扫描只创建一条', async () => {
    await updateUserSettings({ reviewDayOfWeek: 2, dailyCheckHour: 20 });
    expect(await runReminderScan(monday)).toEqual({ created: 0 });
    const scans = await Promise.all([runReminderScan(tuesday), runReminderScan(tuesday)]);
    expect(scans.map(s => s.created).sort()).toEqual([0, 1]);
    expect(await runReminderScan(sunday)).toEqual({ created: 0 });
    expect(await prisma.notification.count()).toBe(1);
  });
});

describe('输入和关联校验', () => {
  it.each<Record<string, string>>([{ cadenceTimes: '0' }, { cadenceTimes: '1.5' }, { targetValue: 'Infinity' },
    { targetValue: '-1' }, { dueAt: '2026-02-30' }, { template: 'unknown' }])('拒绝非法计划 %j', async fields => {
    const state = await createPlanAction({}, form({ title: 'test', template: 'weekly', ...fields }));
    expect(state.error).toBeTruthy();
    expect(await prisma.plan.count()).toBe(0);
  });

  it('保存编辑时可清空字段并更改节奏', async () => {
    const plan = await createPlan({ title: '原计划', description: '内容', targetValue: 2, targetUnit: '本', dueAt: monday });
    await updatePlanAction({}, form({ id: plan.id, title: '新计划', description: '', targetValue: '',
      targetUnit: '', dueAt: '', cadence: 'weekly', cadenceTimes: '2' }));
    expect(await getPlan(plan.id)).toMatchObject({ title: '新计划', description: '', targetValue: null,
      targetUnit: null, dueAt: null, cadence: 'weekly', cadenceTimes: 2 });
  });

  it('拒绝无效的循环类型或非整数时间', async () => {
    const plan = await createPlan({ title: 'test' });
    expect((await createTaskAction({}, form({ planId: plan.id, title: 't', recurrence: 'bad' }))).error).toBeTruthy();
    expect((await updateSettingsAction({}, form({ dailyCheckHour: '2.5' }))).error).toBeTruthy();
  });

  it('拒绝将任务、打卡或回顾关联到其他用户的计划', async () => {
    const foreign = await prisma.plan.create({ data: { title: 'foreign', user: { create: { name: 'other' } } } });
    const planId = foreign.id;
    await expect(createTask({ planId, title: 'x' })).rejects.toMatchObject({ code: 'not_found' });
    await expect(createCheckIn({ planId })).rejects.toMatchObject({ code: 'not_found' });
    await expect(createReview({ planId, period: 'week', rangeStart: monday, rangeEnd: tuesday }))
      .rejects.toMatchObject({ code: 'not_found' });
  });

  it('任务打卡自动归属所属计划，拒绝不相符的组合', async () => {
    const a = await createPlan({ title: 'a' });
    const b = await createPlan({ title: 'b' });
    const task = await createTask({ planId: a.id, title: 't' });
    await expect(createCheckIn({ taskId: task.id, planId: b.id })).rejects.toThrow();
    expect((await createCheckIn({ taskId: task.id })).planId).toBe(a.id);
  });

  it('首页和详情的打卡统计一致，排除未来记录', async () => {
    const p = await createPlan({ title: 'a', cadence: 'weekly', cadenceTimes: 3 });
    await createCheckIn({ planId: p.id, value: 1, occurredAt: monday });
    await createCheckIn({ planId: p.id, value: 3, occurredAt: sunday });
    for (const data of [(await listActivePlansOverview(tuesday))[0], await getPlanProgress(p.id, tuesday)]) {
      expect(data).toMatchObject({ progress: 1, thisPeriodCount: 1 });
    }
  });
});
