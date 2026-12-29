export interface Reminder { nextAt: number; day: string; done: number; index: number }

export const SNOOZE_MIN = 5;

export const schedule = (r: Reminder, minutes: number, now: number): Reminder => ({ ...r, nextAt: now + minutes * 60_000 });

export const isDue = (r: Reminder, now: number): boolean => r.nextAt > 0 && now >= r.nextAt;

export const rollDay = (r: Reminder, day: string): Reminder => (r.day === day ? r : { ...r, day, done: 0 });

export const complete = (r: Reminder, intervalMin: number, now: number, day: string): Reminder => {
  const today = rollDay(r, day);
  return schedule({ ...today, done: today.done + 1, index: today.index + 1 }, intervalMin, now);
};
