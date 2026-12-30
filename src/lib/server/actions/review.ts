import 'server-only';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { ownPlan, ActionError, missingRecord } from './_shared';
import { mondayOf } from '@/lib/rules/calendar';
import { periodRange, reviewStats, type ReviewPeriod } from '@/lib/rules/review';

type Reflection = { wentWell?: string; blocked?: string; adjustments?: string };

export async function createReview(input: Reflection & {
  planId?: string;
  period: ReviewPeriod;
  rangeStart: Date;
  rangeEnd: Date;
}) {
  const userId = await getCurrentUserId();
  if (input.planId) await ownPlan(input.planId, userId);
  if (!(input.rangeStart <= input.rangeEnd)) throw new ActionError('bad_input', '周期范围无效');
  return prisma.review.create({ data: { ...input, userId } });
}

const include = { plan: { select: { id: true, title: true } } };

export async function listReviews() {
  const userId = await getCurrentUserId();
  return prisma.review.findMany({
    where: { userId }, include, orderBy: [{ rangeStart: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function getReview(id: string) {
  const userId = await getCurrentUserId();
  return prisma.review.findUnique({ where: { id, userId }, include });
}

export async function updateReview(id: string, patch: Reflection) {
  const userId = await getCurrentUserId();
  return prisma.review.update({ where: { id, userId }, data: patch }).catch(missingRecord);
}

export async function deleteReview(id: string) {
  const userId = await getCurrentUserId();
  return prisma.review.delete({ where: { id, userId } }).catch(missingRecord);
}

export async function getReviewPrefill(period: ReviewPeriod, planId?: string, now = new Date()) {
  const userId = await getCurrentUserId();
  const { rangeStart, rangeEnd } = periodRange(period, now);
  const scope = { userId, planId };
  const plan = planId ? await ownPlan(planId, userId) : null;
  const range = { gte: rangeStart, lte: rangeEnd };
  const completed = { completedAt: range };
  // Each task counts once, including recurring tasks completed multiple times.
  const [before, checkIns, tasks] = await Promise.all([
    prisma.checkIn.aggregate({
      where: { ...scope, occurredAt: { lt: rangeStart } }, _sum: { value: true },
    }),
    prisma.checkIn.findMany({
      where: { ...scope, occurredAt: range }, select: { occurredAt: true, value: true },
    }),
    prisma.task.findMany({
      where: {
        ...scope,
        OR: [
          { createdAt: range }, { dueAt: range }, { completions: { some: completed } },
          { recurrence: { in: ['daily', 'weekly'] }, createdAt: { lte: rangeEnd }, plan: { status: 'active' } },
        ],
      },
      select: { _count: { select: { completions: { where: completed } } } },
    }),
  ]);
  return {
    rangeStart, rangeEnd, planTitle: plan?.title ?? null,
    stats: reviewStats({
      checkIns, rangeStart, rangeEnd, initialProgress: before._sum.value ?? 0,
      tasks: tasks.map(t => ({ status: t._count.completions > 0 ? 'done' : 'todo' })),
    }),
  };
}

export async function hasReviewForCurrentWeek(now = new Date()) {
  const userId = await getCurrentUserId();
  return !!(await prisma.review.findFirst({
    where: { userId, period: 'week', rangeStart: { gte: mondayOf(now), lte: now } },
    select: { id: true },
  }));
}
