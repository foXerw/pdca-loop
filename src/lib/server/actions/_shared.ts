import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';

export class ActionError extends Error {
  constructor(public code: 'not_found' | 'bad_input', message: string) {
    super(message);
  }
}

export async function ownPlan(id: string, userId: string) {
  const plan = await prisma.plan.findUnique({ where: { id, userId }, select: { id: true, title: true } });
  if (!plan) throw new ActionError('not_found', '计划不存在');
  return plan;
}

export function missingRecord(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    throw new ActionError('not_found', '记录已不存在，请刷新页面');
  }
  throw error;
}
