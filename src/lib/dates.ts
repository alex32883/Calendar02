/** Month is 1–12 (human); internally JS uses 0–11. */
export function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Monday-first week: Mon = 0 … Sun = 6 */
export function mondayWeekday(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/** Inclusive range for a calendar month (YYYY-MM-DD). */
export function monthRangeYmd(year: number, month1to12: number): {
  from: string;
  to: string;
} {
  const first = new Date(year, month1to12 - 1, 1);
  const last = new Date(year, month1to12, 0);
  return { from: toYmd(first), to: toYmd(last) };
}

/** 42 cells: 6 rows × 7 columns, Monday-first. */
export function getCalendarGrid(year: number, month1to12: number): Date[] {
  const first = new Date(year, month1to12 - 1, 1);
  const offset = mondayWeekday(first);
  const start = new Date(year, month1to12 - 1, 1 - offset);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

export function isSameYmd(a: Date, b: Date): boolean {
  return toYmd(a) === toYmd(b);
}

export function isToday(d: Date): boolean {
  return isSameYmd(d, new Date());
}

export function formatMonthTitle(year: number, month1to12: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month1to12 - 1, 1));
}
