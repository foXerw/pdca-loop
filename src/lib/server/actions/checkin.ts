import 'server-only';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { ownPlan, ActionError } from './_shared';
import { summarizePlan } from '@/lib/rules/overview';
import { mondayOf } from '@/lib/rules/calendar';

export async function createCheckIn(input: {
  planId?: string;
  taskId?: string;
  value?: number;
  note?: string;
  mood?: string;
  occurredAt?: Date;
}) {
  const userId = await getCurrentUserId();
  let { planId } = input;
  if (input.taskId) {
    const task = await prisma.task.findUnique({
      where: { id: input.taskId, userId, plan: { userId } }, select: { planId: true },
    });
    if (!task || (planId && task.planId !== planId)) {
      throw new ActionError('not_found', '任务不存在或不属于该计划');
    }
    planId = task.planId;
  } else if (planId) {
    await ownPlan(planId, userId);
  } else {
    throw new ActionError('bad_input', '打卡需要关联计划或任务');
  }
  return prisma.checkIn.create({ data: { ...input, userId, planId, occurredAt: input.occurredAt ?? new Date() } });
}

export async function listCheckIns(planId: string, take?: number) {
  const userId = await getCurrentUserId();
  return prisma.checkIn.findMany({
    where: { planId, userId }, orderBy: { occurredAt: 'desc' }, take,
  });
}

export async function getPlanProgress(planId: string, now = new Date()) {
  const userId = await getCurrentUserId();
  const plan = await prisma.plan.findUnique({
    where: { id: planId, userId },
    select: {
      cadence: true, cadenceTimes: true,
      checkIns: { where: { userId }, select: { value: true, occurredAt: true } },
    },
  });
  if (!plan) throw new ActionError('not_found', '计划不存在');
  return summarizePlan(plan, plan.checkIns, now);
}

export async function weekActivity(now: Date) {
  const userId = await getCurrentUserId();
  const entries = await prisma.checkIn.findMany({
    where: { userId, occurredAt: { gte: mondayOf(now), lte: now } }, select: { occurredAt: true },
  });
  const counts = Array<number>(7).fill(0);
  for (const entry of entries) counts[(entry.occurredAt.getDay() + 6) % 7]++;
  return counts;
}
