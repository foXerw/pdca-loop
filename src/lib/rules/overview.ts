import { mondayOf, startOfDay } from './calendar';
import { planKind, type PlanLike } from './kind';
import { sumProgress, type CheckInValue } from './progress';
import { computeStreak, type CheckInDate } from './streak';

export function summarizePlan(plan: PlanLike, records: (CheckInValue & CheckInDate)[], now: Date) {
  const { cadence, cadenceTimes } = planKind(plan);
  const checkIns = records.filter(c => c.occurredAt <= now);
  const today = startOfDay(now);
  const monday = mondayOf(now);
  return {
    progress: sumProgress(checkIns),
    streak: computeStreak(checkIns, now, cadence, cadenceTimes ?? 1),
    checkedToday: checkIns.some(c => c.occurredAt >= today),
    thisPeriodCount: cadence === 'weekly' ? checkIns.filter(c => c.occurredAt >= monday).length : null,
  };
}
