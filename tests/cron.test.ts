import { afterEach, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/cron/reminders/route';
import { runReminderScan } from '@/lib/server/actions/reminder';

vi.mock('@/lib/server/actions/reminder', () => ({ runReminderScan: vi.fn().mockResolvedValue({ created: 0 }) }));

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it('未配置或令牌不匹配时拒绝执行扫描', async () => {
  const req = new Request('http://localhost/api/cron/reminders');
  vi.stubEnv('CRON_SECRET', '');
  expect((await GET(req)).status).toBe(403);
  vi.stubEnv('CRON_SECRET', 'test-only');
  expect((await GET(req)).status).toBe(401);
  expect(runReminderScan).not.toHaveBeenCalled();
});

it('支持 Bearer 以及旧版调度地址', async () => {
  vi.stubEnv('CRON_SECRET', 'test-only');
  const url = 'http://localhost/api/cron/reminders';
  const res = await GET(new Request(url, { headers: { authorization: 'Bearer test-only' } }));
  expect(await res.json()).toEqual({ created: 0 });
  expect((await GET(new Request(url + '?secret=test-only'))).status).toBe(200);
  expect(runReminderScan).toHaveBeenCalledTimes(2);
});
