import type {
  CalendarEvent,
  CalendarEventInput,
  RecurrenceFrequency,
  RecurrenceInput,
  Weekday,
} from '@ismou-workspace/calendar-contracts';
import { TZDate } from '@date-fns/tz';
import { addDays, addHours, format } from 'date-fns';

/**
 * What the event form edits: dates and times as the inputs hold them, in the event's own time
 * zone (the viewer's for a new event), so editing never moves an event made elsewhere.
 */
export interface EventFormValues {
  /** The calendar it goes in (`entityKey`), of any provider. */
  calendarKey: string;
  title: string;
  location: string;
  description: string;
  allDay: boolean;
  /** `yyyy-MM-dd`. */
  startDate: string;
  /** `HH:mm`. */
  startTime: string;
  endDate: string;
  endTime: string;
  frequency: 'none' | RecurrenceFrequency;
  interval: string;
  weekdays: Weekday[];
  endKind: 'never' | 'until' | 'count';
  untilDate: string;
  count: string;
}

const DATE = 'yyyy-MM-dd';
const TIME = 'HH:mm';

/** A new event at `start`, for an hour (a whole day when `allDay`). */
export function newEventValues(start: Date, calendarKey: string, allDay = false): EventFormValues {
  const end = allDay ? start : addHours(start, 1);
  return {
    calendarKey,
    title: '',
    location: '',
    description: '',
    allDay,
    startDate: format(start, DATE),
    startTime: format(start, TIME),
    endDate: format(end, DATE),
    endTime: format(end, TIME),
    frequency: 'none',
    interval: '1',
    weekdays: [],
    endKind: 'never',
    untilDate: format(addDays(start, 30), DATE),
    count: '10',
  };
}

/** An existing event, in its own zone. An all-day event's end day is inclusive. */
export function eventValues(event: CalendarEvent, calendarKey: string): EventFormValues {
  const start = new TZDate(event.start, event.timeZone);
  const zonedEnd = new TZDate(event.end, event.timeZone);
  const end = event.allDay ? addDays(zonedEnd, -1) : zonedEnd;
  const recurrence = event.recurrence;
  return {
    calendarKey,
    title: event.title,
    location: event.location ?? '',
    description: event.description ?? '',
    allDay: event.allDay,
    startDate: format(start, DATE),
    startTime: format(start, TIME),
    endDate: format(end, DATE),
    endTime: format(end, TIME),
    frequency: recurrence?.frequency ?? 'none',
    interval: String(recurrence?.interval ?? 1),
    weekdays: recurrence?.weekdays ?? [],
    endKind: recurrence?.end.kind ?? 'never',
    untilDate:
      recurrence?.end.kind === 'until' ? recurrence.end.date : format(addDays(start, 30), DATE),
    count: recurrence?.end.kind === 'count' ? String(recurrence.end.count) : '10',
  };
}

function recurrenceOf(values: EventFormValues): RecurrenceInput | null {
  if (values.frequency === 'none') return null;
  return {
    frequency: values.frequency,
    interval: Number(values.interval) || 1,
    weekdays: values.frequency === 'weekly' ? values.weekdays : [],
    end:
      values.endKind === 'until'
        ? { kind: 'until', date: values.untilDate }
        : values.endKind === 'count'
          ? { kind: 'count', count: Number(values.count) || 1 }
          : { kind: 'never' },
  };
}

/** The instant of a date and a time (`yyyy-MM-dd`, `HH:mm`) of `timeZone`. */
function instantOf(date: string, time: string, timeZone: string, plusDays = 0): Date {
  const [year = Number.NaN, month = Number.NaN, day = Number.NaN] = date.split('-').map(Number);
  const [hours = Number.NaN, minutes = Number.NaN] = time.split(':').map(Number);
  return new Date(new TZDate(year, month - 1, day + plusDays, hours, minutes, timeZone).getTime());
}

/**
 * What a provider takes: instants of `timeZone` (the event's); an all-day event ends the
 * midnight after its last day. Its calendar is the envelope's parent.
 */
export function eventInput(values: EventFormValues, timeZone: string): CalendarEventInput {
  const start = instantOf(values.startDate, values.allDay ? '00:00' : values.startTime, timeZone);
  const end = values.allDay
    ? instantOf(values.endDate, '00:00', timeZone, 1)
    : instantOf(values.endDate, values.endTime, timeZone);
  return {
    title: values.title,
    location: values.location,
    description: values.description,
    allDay: values.allDay,
    start: Number.isNaN(start.getTime()) ? '' : start.toISOString(),
    end: Number.isNaN(end.getTime()) ? '' : end.toISOString(),
    timeZone,
    recurrence: recurrenceOf(values),
  };
}
