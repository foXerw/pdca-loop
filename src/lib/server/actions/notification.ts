import 'server-only';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { missingRecord } from './_shared';
import type { Notification } from '@prisma/client';

export function notificationItem(n: Notification) {
  const base = { id: n.id, read: !!n.readAt, createdAt: n.createdAt };
  try {
    const { title, body, href } = JSON.parse(n.payload);
    if (typeof title === 'string' && typeof body === 'string' && typeof href === 'string' &&
        /^\/(?:reviews\/new|plans\/[\w-]+)?$/.test(href)) {
      return { ...base, title, body, href };
    }
  } catch {
    // Entries from earlier versions can have malformed payloads.
  }
  return { ...base, title: n.type, body: '', href: '/' };
}

export async function listNotifications(take?: number) {
  const userId = await getCurrentUserId();
  const unread = await prisma.notification.findMany({
    where: { userId, readAt: null }, orderBy: { createdAt: 'desc' }, take,
  });
  if (take && unread.length === take) return unread;
  const read = await prisma.notification.findMany({
    where: { userId, readAt: { not: null } }, orderBy: { createdAt: 'desc' },
    take: take ? take - unread.length : undefined,
  });
  return [...unread, ...read];
}

export async function unreadNotificationCount() {
  const userId = await getCurrentUserId();
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markNotificationRead(id: string) {
  const userId = await getCurrentUserId();
  return prisma.notification.update({
    where: { id, userId }, data: { readAt: new Date() },
  }).catch(missingRecord);
}

export async function markAllNotificationsRead() {
  const userId = await getCurrentUserId();
  const res = await prisma.notification.updateMany({
    where: { userId, readAt: null }, data: { readAt: new Date() },
  });
  return res.count;
}
