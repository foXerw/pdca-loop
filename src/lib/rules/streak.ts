import type { PlanCadence } from './kind';
import { mondayOf } from './calendar';

export type CheckInDate = { occurredAt: Date };

// Map local calendar days to integers. A DST transition is still exactly one day.
function dayIndex(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

export function computeStreak(
  checkIns: CheckInDate[],
  today: Date,
  cadence: PlanCadence = 'daily',
  cadenceTimes = 1,
) {
  if (cadence === 'none') return { current: 0, longest: 0 };
  const weekly = cadence === 'weekly';
  const step = weekly ? 7 : 1;
  const threshold = weekly && Number.isInteger(cadenceTimes) && cadenceTimes > 0 ? cadenceTimes : 1;
  const period = (d: Date) => dayIndex(weekly ? mondayOf(d) : d);
  const counts = new Map<number, number>();
  for (const { occurredAt } of checkIns) {
    if (occurredAt > today) continue;
    const key = period(occurredAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  // Only begin a run at its first qualifying period. The unfinished current
  // period has a grace window, so a run ending one period ago is still active.
  const qualifies = (key: number) => (counts.get(key) ?? 0) >= threshold;
  const currentPeriod = period(today);
  let current = 0;
  let longest = 0;
  for (const key of counts.keys()) {
    if (!qualifies(key) || qualifies(key - step)) continue;
    let length = 1;
    while (qualifies(key + length * step)) length++;
    if (key + length * step >= currentPeriod) current = length;
    longest = Math.max(longest, length);
  }
  return { current, longest };
}
