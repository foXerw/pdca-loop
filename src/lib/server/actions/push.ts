import 'server-only';
import webpush from 'web-push';
import { prisma } from '@/lib/db';
import { getCurrentUserId } from '@/lib/server/context';
import { ActionError } from './_shared';

export type PushSubscriptionInput = {
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
};

// 懒配置 VAPID（未设置密钥时空跑，应用内通知仍工作）。懒加载便于测试时注入 env。
let vapidConfigured = false;
function ensureVapid(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  if (!vapidConfigured) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:dev@pdca-loop.local',
      pub,
      priv,
    );
    vapidConfigured = true;
  }
  return true;
}

// A subscription is client-supplied, but delivery is a server-side HTTP request.
// Check stored endpoints as well as new subscriptions before any network I/O.
function allowedEndpoint(endpoint: string): boolean {
  if (typeof endpoint !== 'string' || !URL.canParse(endpoint)) return false;
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return false;
  const hosts = [
    'fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com',
    ...(process.env.WEB_PUSH_HOSTS ?? '').split(',').map(host => host.trim().toLowerCase()),
  ];
  return hosts.includes(url.hostname) || url.hostname.endsWith('.notify.windows.com');
}

export async function savePushSubscription(sub: PushSubscriptionInput): Promise<void> {
  const userId = await getCurrentUserId();
  const { endpoint, keys } = sub;
  if (!allowedEndpoint(endpoint) ||
      !keys || typeof keys.auth !== 'string' || !keys.auth || typeof keys.p256dh !== 'string' || !keys.p256dh) {
    throw new ActionError('bad_input', '推送订阅格式无效');
  }
  const data = { keys: JSON.stringify(keys) };
  await prisma.pushSubscription.upsert({
    where: { userId_endpoint: { userId, endpoint } },
    create: { userId, endpoint, ...data },
    update: data,
  });
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const userId = await getCurrentUserId();
  if (typeof endpoint !== 'string' || !endpoint) throw new ActionError('bad_input', '订阅地址无效');
  await prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
}

export async function dispatchPush(
  userId: string,
  payload: { title: string; body: string; href: string },
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapid()) return { sent: 0, failed: 0 };
  const subs = await prisma.pushSubscription.findMany({ where: { userId } });
  let sent = 0;
  let failed = 0;
  const body = JSON.stringify(payload);
  for (const s of subs) {
    if (!allowedEndpoint(s.endpoint)) {
      failed++;
      continue;
    }
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: JSON.parse(s.keys) as { p256dh: string; auth: string } },
        body,
        { timeout: 10_000 },
      );
      sent += 1;
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error &&
          (error.statusCode === 404 || error.statusCode === 410)) {
        await prisma.pushSubscription.deleteMany({ where: { id: s.id, userId, keys: s.keys } });
      }
      failed += 1;
    }
  }
  return { sent, failed };
}
