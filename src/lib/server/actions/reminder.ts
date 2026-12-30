import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { getUserSettings } from './settings';
import { listTodaysTasks } from './task';
import { hasReviewForCurrentWeek } from './review';
import { startOfDay, mondayOf } from '@/lib/rules/calendar';
import { summarizePlan } from '@/lib/rules/overview';
import { dispatchPush } from './push';
import { computeDueReminders, type ReminderInput } from '@/lib/rules/reminder';

export async function runReminderScan(now = new Date()) {
  const settings = await getUserSettings();
  if (now.getHours() < settings.dailyCheckHour) return { created: 0 };
  const userId = await getCurrentUserId();
  // Only the current and preceding period can determine whether a streak is at risk.
  const since = startOfDay(mondayOf(now), -7);
  const [dueTasks, reviewDone, plans] = await Promise.all([
    listTodaysTasks(now),
    hasReviewForCurrentWeek(now),
    prisma.plan.findMany({
      where: { userId, status: 'active', cadence: { in: ['daily', 'weekly'] } },
      select: {
        id: true, title: true, cadence: true, cadenceTimes: true,
        checkIns: { where: { userId, occurredAt: { gte: since, lte: now } }, select: { occurredAt: true } },
      },
    }),
  ]);
  const atRiskPlans: ReminderInput['atRiskPlans'] = [];
  for (const plan of plans) {
    const { id, title, cadence, cadenceTimes } = plan;
    const { streak, checkedToday, thisPeriodCount } = summarizePlan(plan, plan.checkIns, now);
    if (!streak.current) continue;
    if (cadence === 'daily' && !checkedToday) atRiskPlans.push({ id, title, cadence, remaining: 1 });
    if (cadence === 'weekly') {
      const remaining = (cadenceTimes ?? 1) - (thisPeriodCount ?? 0);
      if (remaining > 0) atRiskPlans.push({ id, title, cadence, remaining });
    }
  }
  const candidates = computeDueReminders({ settings, dueTasks, reviewDueWeek: !reviewDone, atRiskPlans }, now);
  if (!candidates.length) return { created: 0 };

  const existing = await prisma.notification.findMany({
    where: { userId, dedupKey: { in: candidates.map(r => r.key) } }, select: { dedupKey: true },
  });
  const seen = new Set(existing.map(n => n.dedupKey));
  let created = 0;
  for (const { type, key, ...message } of candidates) {
    if (seen.has(key)) continue;
    try {
      await prisma.notification.create({
        data: { userId, type, dedupKey: key, payload: JSON.stringify({ key, ...message }), createdAt: now },
      });
    } catch (error) {
      // A parallel timer or cron invocation won the race. Only the winner sends push.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') continue;
      throw error;
    }
    created++;
    await dispatchPush(userId, message).catch(() => console.error('[reminder] 推送失败，站内通知已保存'));
  }
  return { created };
}
