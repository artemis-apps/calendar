import type { Calendar, CalendarFields } from '@ismou-workspace/calendar-contracts';
import { and, asc, eq } from 'drizzle-orm';
import type { CalendarDatabase } from '../../database/calendar-database';
import { calendarEvents } from '../events/calendar-event.entity';
import { calendars } from './calendar.entity';

/** A calendar as stored: its data, and what the envelope tells of it. */
export interface StoredCalendar {
  id: string;
  ownerId: string;
  calendar: Calendar;
  createdAt: Date;
  updatedAt: Date;
}

type CalendarRow = typeof calendars.$inferSelect;

const toStored = (row: CalendarRow): StoredCalendar => ({
  id: row.id,
  ownerId: row.ownerId,
  calendar: { name: row.name, color: row.color },
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

/** Calendars, always read for their owner. */
export function createCalendarRepository(database: CalendarDatabase) {
  return {
    findOwned(ownerId: string, calendarId: string): StoredCalendar | undefined {
      const row = database
        .select()
        .from(calendars)
        .where(and(eq(calendars.ownerId, ownerId), eq(calendars.id, calendarId)))
        .get();
      return row && toStored(row);
    },

    /** By name. */
    listOwned(ownerId: string): StoredCalendar[] {
      return database
        .select()
        .from(calendars)
        .where(eq(calendars.ownerId, ownerId))
        .orderBy(asc(calendars.name), asc(calendars.createdAt))
        .all()
        .map(toStored);
    },

    create(ownerId: string, fields: CalendarFields): StoredCalendar {
      const now = new Date();
      return toStored(
        database
          .insert(calendars)
          .values({ ...fields, ownerId, createdAt: now, updatedAt: now })
          .returning()
          .get(),
      );
    },

    update(calendarId: string, fields: CalendarFields): void {
      database
        .update(calendars)
        .set({ ...fields, updatedAt: new Date() })
        .where(eq(calendars.id, calendarId))
        .run();
    },

    /** Its events go with it. */
    delete(calendarId: string): void {
      database.transaction((transaction) => {
        transaction.delete(calendarEvents).where(eq(calendarEvents.calendarId, calendarId)).run();
        transaction.delete(calendars).where(eq(calendars.id, calendarId)).run();
      });
    },

    /** Every calendar and event of an account. */
    deleteOwnedBy(ownerId: string): void {
      database.transaction((transaction) => {
        transaction.delete(calendarEvents).where(eq(calendarEvents.ownerId, ownerId)).run();
        transaction.delete(calendars).where(eq(calendars.ownerId, ownerId)).run();
      });
    },
  };
}

export type CalendarRepository = ReturnType<typeof createCalendarRepository>;
