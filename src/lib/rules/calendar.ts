/** Calendar boundaries use the application server's local time, including DST. */
export function startOfDay(date: Date, offset = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

export function mondayOf(date: Date): Date {
  return startOfDay(date, -((date.getDay() + 6) % 7));
}

export function dayKey(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n, index) => String(n).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

export function weekMondayKey(date: Date): string {
  return dayKey(mondayOf(date));
}

export function reviewDayReached(now: Date, reviewDay: number) {
  return (now.getDay() + 6) % 7 >= (reviewDay + 6) % 7;
}
