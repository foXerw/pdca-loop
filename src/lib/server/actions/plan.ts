import 'server-only';
import type { Plan } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { ActionError, missingRecord } from './_shared';
import { summarizePlan } from '@/lib/rules/overview';
import type { PlanCadence } from '@/lib/rules/kind';

export type PlanStatus = 'active' | 'paused' | 'done' | 'archived';

type PlanFields = {
  title: string;
  cadence?: PlanCadence;
  cadenceTimes?: number | null;
  targetValue?: number | null;
  targetUnit?: string | null;
  dueAt?: Date | null;
  description?: string;
};

function normalize(input: Partial<PlanFields>) {
  const { cadence, cadenceTimes, targetValue } = input;
  if (cadenceTimes != null && (!Number.isInteger(cadenceTimes) || cadenceTimes < 1)) {
    throw new ActionError('bad_input', '每周次数必须是正整数');
  }
  if (targetValue != null && (!Number.isFinite(targetValue) || targetValue <= 0)) {
    throw new ActionError('bad_input', '目标值必须大于零');
  }
  return { ...input, cadenceTimes: cadence && cadence !== 'weekly' ? null : cadenceTimes };
}

export async function createPlan(input: PlanFields): Promise<Plan> {
  const userId = await getCurrentUserId();
  return prisma.plan.create({ data: { ...normalize({ cadence: 'none', ...input }), title: input.title, userId } });
}

export async function listPlans() {
  const userId = await getCurrentUserId();
  return prisma.plan.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
}

export type PlanOverview = Plan & ReturnType<typeof summarizePlan>;

export async function listPlanOverviews(now: Date, status?: PlanStatus): Promise<PlanOverview[]> {
  const userId = await getCurrentUserId();
  const plans = await prisma.plan.findMany({
    where: { userId, status },
    orderBy: { createdAt: 'desc' },
    include: {
      checkIns: {
        where: { userId, occurredAt: { lte: now } },
        select: { value: true, occurredAt: true },
      },
    },
  });
  return plans.map(({ checkIns, ...plan }) => ({ ...plan, ...summarizePlan(plan, checkIns, now) }));
}

export function listActivePlansOverview(now = new Date()) {
  return listPlanOverviews(now, 'active');
}

export async function getPlan(id: string) {
  const userId = await getCurrentUserId();
  return prisma.plan.findUnique({ where: { id, userId } });
}

export async function updatePlan(id: string, patch: Partial<PlanFields>) {
  const userId = await getCurrentUserId();
  return prisma.plan.update({ where: { id, userId }, data: normalize(patch) }).catch(missingRecord);
}

export async function setPlanStatus(id: string, status: PlanStatus) {
  const userId = await getCurrentUserId();
  return prisma.plan.update({ where: { id, userId }, data: { status } }).catch(missingRecord);
}
