import { capitalize } from '@ismou-workspace/translations';
import {
  addDays,
  addMonths,
  addWeeks,
  type Locale as DateLocale,
  differenceInMinutes,
  format,
  isSameMonth,
  set,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import type { Occurrence } from '../events/occurrences';

/** When an occurrence happens: all the helpers below read. */
type Timed = Pick<Occurrence, 'start' | 'end' | 'allDay'>;

export const CALENDAR_VIEWS = ['month', 'week', 'day', 'agenda'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** Weeks start on Monday. */
export const WEEK_STARTS_ON = 1;
/** How far the agenda looks ahead. */
const AGENDA_DAYS = 30;

export function parseCalendarView(value: string | null): CalendarView {
  return (CALENDAR_VIEWS as readonly string[]).includes(value ?? '')
    ? (value as CalendarView)
    : 'month';
}

export interface DateRange {
  /** Inclusive. */
  from: Date;
  /** Exclusive. */
  to: Date;
}

/** The days a view covers around `date`: six whole weeks for a month. */
export function rangeOf(view: CalendarView, date: Date): DateRange {
  switch (view) {
    case 'month': {
      const from = startOfWeek(startOfMonth(date), { weekStartsOn: WEEK_STARTS_ON });
      return { from, to: addDays(from, 42) };
    }
    case 'week': {
      const from = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
      return { from, to: addDays(from, 7) };
    }
    case 'day':
      return { from: startOfDay(date), to: addDays(startOfDay(date), 1) };
    case 'agenda':
      return { from: startOfDay(date), to: addDays(startOfDay(date), AGENDA_DAYS) };
  }
}

/** The date one step before (`-1`) or after (`1`) in the view. */
export function stepOf(view: CalendarView, date: Date, direction: -1 | 1): Date {
  switch (view) {
    case 'month':
      return addMonths(date, direction);
    case 'week':
      return addWeeks(date, direction);
    case 'day':
      return addDays(date, direction);
    case 'agenda':
      return addDays(date, direction * AGENDA_DAYS);
  }
}

/** The view's title in `locale`, capitalized as a title: "June 2026", "Décembre 2026"... */
export function titleOf(view: CalendarView, date: Date, locale: DateLocale): string {
  const { from, to } = rangeOf(view, date);
  const last = addDays(to, -1);
  const show = (day: Date, pattern: string) =>
    capitalize(format(day, pattern, { locale }), locale.code ?? 'en');
  switch (view) {
    case 'month':
      return show(date, 'MMMM yyyy');
    case 'week':
    case 'agenda':
      return isSameMonth(from, last)
        ? `${show(from, 'd')} – ${show(last, 'd MMMM yyyy')}`
        : `${show(from, 'd MMM')} – ${show(last, 'd MMM yyyy')}`;
    case 'day':
      return show(date, 'EEEE d MMMM yyyy');
  }
}

/** The days of a range, one by one. */
export function daysOf({ from, to }: DateRange): Date[] {
  const days: Date[] = [];
  for (let day = startOfDay(from); day < to; day = addDays(day, 1)) days.push(day);
  return days;
}

/** Whether an occurrence happens (at least partly) on `day`. */
export function happensOn(occurrence: Timed, day: Date): boolean {
  return new Date(occurrence.start) < addDays(day, 1) && new Date(occurrence.end) > day;
}

/** Shown in the all-day row: all-day events, and timed ones lasting a whole day or more. */
export function isAllDayLike(occurrence: Timed): boolean {
  return (
    occurrence.allDay ||
    differenceInMinutes(new Date(occurrence.end), new Date(occurrence.start)) >= 24 * 60
  );
}

/**
 * The part of a timed occurrence within `day`, in wall-clock minutes (what the grid's hours
 * show): 10:00 is 600 even on a day that lost an hour to daylight saving.
 */
export function minutesWithin(occurrence: Timed, day: Date): { start: number; end: number } {
  const wallMinutes = (instant: Date) => instant.getHours() * 60 + instant.getMinutes();
  const start = new Date(occurrence.start);
  const end = new Date(occurrence.end);
  return {
    start: start <= day ? 0 : wallMinutes(start),
    end: end >= addDays(day, 1) ? 24 * 60 : wallMinutes(end),
  };
}

/** The moment of `day` at a wall-clock time (minutes since its midnight). */
export function atMinutes(day: Date, minutes: number): Date {
  return set(day, { hours: Math.floor(minutes / 60), minutes: minutes % 60 });
}

/** "9:00 AM – 10:30 AM" in `locale`, or `allDay` ("All day"). */
export function timeLabel(occurrence: Timed, allDay: string, locale: DateLocale): string {
  if (occurrence.allDay) return allDay;
  const time = (instant: string) => format(new Date(instant), 'p', { locale });
  return `${time(occurrence.start)} – ${time(occurrence.end)}`;
}

/** `YYYY-MM-DD` of a local date. */
export function dateParam(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}
