import { randomUUID } from 'node:crypto';
import type { Recurrence } from '@ismou-workspace/calendar-contracts';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Events (`calendar.event`), each in one calendar of its owner. A repeating event is one row:
 * its occurrences are its rule's, minus `exceptions`.
 */
export const calendarEvents = sqliteTable(
  'calendar_events',
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    /** Account id of the owner: its calendar's. */
    ownerId: text().notNull(),
    /** Its calendar (`calendars.id`); deleting the calendar deletes its events first. */
    calendarId: text().notNull(),
    title: text().notNull(),
    description: text(),
    location: text(),
    allDay: integer({ mode: 'boolean' }).notNull(),
    /** The first occurrence's start and (exclusive) end. */
    startsAt: integer({ mode: 'timestamp_ms' }).notNull(),
    endsAt: integer({ mode: 'timestamp_ms' }).notNull(),
    /**
     * The last moment any occurrence ends (`null`: never, an endless series): lets a range
     * query skip the series that are over without expanding them.
     */
    lastEndsAt: integer({ mode: 'timestamp_ms' }),
    timeZone: text().notNull(),
    recurrence: text({ mode: 'json' }).$type<Recurrence>(),
    /** Starts (ISO instants) of the occurrences removed from the series. */
    exceptions: text({ mode: 'json' }).$type<string[]>().notNull(),
    /** The account and the app that created it. */
    createdByAccountId: text().notNull(),
    createdByAppId: text().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    index('calendar_events_owner_index').on(table.ownerId),
    index('calendar_events_calendar_index').on(table.calendarId),
    index('calendar_events_range_index').on(table.startsAt, table.lastEndsAt),
  ],
);
