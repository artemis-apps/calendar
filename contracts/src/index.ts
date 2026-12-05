/* The `calendar.calendar` and `calendar.event` entity types (docs/architecture/entities/). */

export {
  type BirthdayOccurrence,
  birthdaysInRange,
  type WithBirthday,
} from './birthdays.ts';

export {
  CALENDAR_COLORS,
  CALENDAR_TYPE_ID,
  type Calendar,
  type CalendarColor,
  CalendarColorSchema,
  type CalendarFields,
  type CalendarInput,
  CalendarInputSchema,
  CalendarSchema,
  calendarType,
} from './calendar.type.ts';
export {
  type CalendarEvent,
  type CalendarEventFields,
  type CalendarEventInput,
  CalendarEventInputSchema,
  CalendarEventSchema,
  EVENT_OPERATIONS,
  EVENT_TYPE_ID,
  type EventListParams,
  EventListParamsSchema,
  EventProvenanceSchema,
  eventInputOf,
  eventType,
  MAX_EVENT_RANGE_DAYS,
  type OccurrenceDeletion,
  OccurrenceDeletionSchema,
  RECURRENCE_FREQUENCIES,
  type Recurrence,
  type RecurrenceEnd,
  RecurrenceEndSchema,
  type RecurrenceFrequency,
  RecurrenceFrequencySchema,
  type RecurrenceInput,
  RecurrenceSchema,
  TimeZoneSchema,
  WEEKDAYS,
  type Weekday,
  WeekdaySchema,
} from './event.type.ts';
export {
  type EventTiming,
  expandOccurrences,
  type InstantRange,
  isOccurrenceStart,
  lastEndOf,
  type OccurrenceTime,
} from './occurrences.ts';
