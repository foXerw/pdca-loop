import 'server-only';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { ownPlan, missingRecord } from './_shared';

export type MilestoneStatus = 'todo' | 'done';
type MilestoneFields = { title: string; targetDate: Date; targetValue?: number | null; order?: number };

export async function createMilestone(input: MilestoneFields & { planId: string }) {
  const userId = await getCurrentUserId();
  await ownPlan(input.planId, userId);
  const last = await prisma.milestone.aggregate({ where: { planId: input.planId }, _max: { order: true } });
  const order = input.order ?? (last._max.order ?? -1) + 1;
  return prisma.milestone.create({ data: { ...input, order } });
}

export async function listMilestonesByPlan(planId: string) {
  const userId = await getCurrentUserId();
  await ownPlan(planId, userId);
  return prisma.milestone.findMany({
    where: { planId }, orderBy: [{ order: 'asc' }, { targetDate: 'asc' }],
  });
}

export async function updateMilestone(id: string, patch: Partial<MilestoneFields & { status: MilestoneStatus }>) {
  const userId = await getCurrentUserId();
  return prisma.milestone.update({ where: { id, plan: { userId } }, data: patch }).catch(missingRecord);
}

export function setMilestoneStatus(id: string, status: MilestoneStatus) {
  return updateMilestone(id, { status });
}

export async function deleteMilestone(id: string) {
  const userId = await getCurrentUserId();
  return prisma.milestone.delete({ where: { id, plan: { userId } } }).catch(missingRecord);
}
