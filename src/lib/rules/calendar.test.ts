import { describe, expect, it } from 'vitest';
import { dayKey, startOfDay, weekMondayKey, reviewDayReached } from './calendar';
import { computeStreak } from './streak';
import { milestoneStatus } from './progress';

describe('本地日历边界', () => {
  it('周一跨年，周日为本周最后一天', () => {
    const sunday = new Date(2027, 0, 3);
    expect(weekMondayKey(sunday)).toBe('2026-12-28');
    expect(weekMondayKey(startOfDay(sunday, 1))).toBe('2027-01-04');
    expect(reviewDayReached(sunday, 0)).toBe(true);
    expect(reviewDayReached(startOfDay(sunday, -1), 0)).toBe(false);
    expect(reviewDayReached(startOfDay(sunday, -1), 5)).toBe(true);
  });

  it('夏令时切换期间仍按日历天数统计', () => {
    const date = new Date(2026, 2, 9, 11);
    const entries = [-2, 0, -1].map(i => ({ occurredAt: startOfDay(date, i) }));
    expect(computeStreak(entries, date)).toEqual({ current: 3, longest: 3 });
  });

  it('历史脏数据里的每周零次不会造成无限循环', () => {
    expect(computeStreak([], new Date(), 'weekly', 0)).toEqual({ current: 0, longest: 0 });
  });

  it('目标日结束前不算逾期', () => {
    const m = { targetDate: new Date(2026, 6, 4), status: 'todo' };
    expect(milestoneStatus(m, 0, new Date(2026, 6, 4, 23, 59))).toBe('todo');
    expect(milestoneStatus(m, 0, new Date(2026, 6, 5))).toBe('overdue');
    expect(dayKey(new Date(2026, 6, 4, 23, 59))).toBe('2026-07-04');
  });
});
