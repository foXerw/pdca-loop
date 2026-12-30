import 'server-only';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { ActionError } from './_shared';

export type UserSettings = { dailyCheckHour: number; reviewDayOfWeek: number };

export async function getUserSettings(): Promise<UserSettings> {
  const userId = await getCurrentUserId();
  const u = await prisma.user.findUnique({
    where: { id: userId },
    select: { dailyCheckHour: true, reviewDayOfWeek: true },
  });
  if (!u) throw new ActionError('not_found', 'user not found');
  return u;
}

export async function updateUserSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  const userId = await getCurrentUserId();
  const { dailyCheckHour, reviewDayOfWeek } = patch;
  if (dailyCheckHour != null && (!Number.isInteger(dailyCheckHour) || dailyCheckHour < 0 || dailyCheckHour > 23)) {
    throw new ActionError('bad_input', '检查时间需为 0 至 23 的整数');
  }
  if (reviewDayOfWeek != null && (!Number.isInteger(reviewDayOfWeek) || reviewDayOfWeek < 0 || reviewDayOfWeek > 6)) {
    throw new ActionError('bad_input', '回顾触发日无效');
  }
  return prisma.user.update({
    where: { id: userId }, data: { dailyCheckHour, reviewDayOfWeek },
    select: { dailyCheckHour: true, reviewDayOfWeek: true },
  });
}
