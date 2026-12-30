// 服务启动时注册一次。在 nodejs 运行时 + 非 test 环境下，启动一个定时器周期跑提醒扫描。
// 适用于自托管 / `next start`。Vercel serverless 实例不保活 interval，请改用 /api/cron/reminders（Vercel Cron）。

const TIMER_KEY = '__reminderTimer';

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NODE_ENV === 'test' || process.env.REMINDER_SCAN_INTERVAL_MS === '0') return;

  const g = globalThis as unknown as { [TIMER_KEY]?: NodeJS.Timeout };
  if (g[TIMER_KEY]) return; // 防止 HMR/重复注册

  const { runReminderScan } = await import('./lib/server/actions/reminder');
  const ms = Number(process.env.REMINDER_SCAN_INTERVAL_MS);
  const intervalMs = Number.isInteger(ms) && ms >= 1000 && ms <= 2_147_483_647 ? ms : 60_000;
  let running = false;
  g[TIMER_KEY] = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await runReminderScan();
    } catch (error) {
      console.error('[reminder scan]', error);
    } finally {
      running = false;
    }
  }, intervalMs);
}
