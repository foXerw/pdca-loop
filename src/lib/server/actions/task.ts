import 'server-only';
import type { Task } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { mondayOf, startOfDay } from '@/lib/rules/calendar';
import { ownPlan, missingRecord, ActionError } from './_shared';

export type Recurrence = 'none' | 'daily' | 'weekly' | 'custom';

export async function createTask(input: {
  planId: string;
  title: string;
  milestoneId?: string;
  dueAt?: Date;
  recurrence?: Recurrence;
  notes?: string;
}) {
  const userId = await getCurrentUserId();
  await ownPlan(input.planId, userId);
  if (input.milestoneId) {
    const milestone = await prisma.milestone.findUnique({
      where: { id: input.milestoneId, planId: input.planId }, select: { id: true },
    });
    if (!milestone) throw new ActionError('not_found', '里程碑不存在');
  }
  return prisma.task.create({ data: { ...input, userId } });
}

// Load at most one recent completion per task, including for the dashboard.
function latestCompletion(now: Date) {
  return {
    where: { completedAt: { gte: mondayOf(now), lte: now } },
    select: { completedAt: true }, orderBy: { completedAt: 'desc' as const }, take: 1,
  };
}

function effectiveTask<T extends Task>(
  { completions, ...task }: T & { completions: { completedAt: Date }[] },
  now: Date,
) {
  const { recurrence } = task;
  if (recurrence === 'daily' || recurrence === 'weekly') {
    const start = recurrence === 'daily' ? startOfDay(now) : mondayOf(now);
    task.status = completions.some(c => c.completedAt >= start) ? 'done' : 'todo';
  }
  return task;
}

export async function listTasksByPlan(planId: string, now = new Date()): Promise<Task[]> {
  const userId = await getCurrentUserId();
  const tasks = await prisma.task.findMany({
    where: { planId, userId }, orderBy: { createdAt: 'asc' },
    include: { completions: latestCompletion(now) },
  });
  return tasks.map(task => effectiveTask(task, now));
}

export type TaskWithPlan = Task & { plan: { id: string; title: string } };

export async function listTodaysTasks(now = new Date()): Promise<TaskWithPlan[]> {
  const userId = await getCurrentUserId();
  const tasks = await prisma.task.findMany({
    where: {
      userId, plan: { userId, status: 'active' },
      OR: [
        { dueAt: { gte: startOfDay(now), lt: startOfDay(now, 1) }, status: 'todo' },
        { recurrence: { in: ['daily', 'weekly'] } },
      ],
    },
    include: { plan: { select: { id: true, title: true } }, completions: latestCompletion(now) },
    orderBy: { createdAt: 'asc' },
  });
  return tasks.map(task => effectiveTask(task, now)).filter(t => t.status === 'todo');
}

export async function completeTask(id: string, now = new Date(), desired?: 'todo' | 'done'): Promise<Task> {
  const userId = await getCurrentUserId();
  return prisma.$transaction(async tx => {
    const task = await tx.task.findUnique({
      where: { id, userId }, include: { completions: latestCompletion(now) },
    });
    if (!task) throw new ActionError('not_found', '任务不存在');
    const current = effectiveTask(task, now);
    const status = desired ?? (current.status === 'done' ? 'todo' : 'done');
    if (current.status === status) return current;
    const since = task.recurrence === 'daily' ? startOfDay(now)
      : task.recurrence === 'weekly' ? mondayOf(now) : undefined;
    return tx.task.update({
      where: { id, userId },
      data: {
        status,
        completions: status === 'done'
          ? { create: { completedAt: now } }
          : { deleteMany: { completedAt: { gte: since, lte: now } } },
      },
    });
  });
}

export async function updateTask(
  id: string,
  patch: Partial<{ title: string; notes: string; dueAt: Date | null; recurrence: Recurrence }>,
) {
  const userId = await getCurrentUserId();
  return prisma.task.update({ where: { id, userId }, data: patch }).catch(missingRecord);
}
