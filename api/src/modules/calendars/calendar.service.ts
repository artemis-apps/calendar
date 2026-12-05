import type { CalendarFields } from '@ismou-workspace/calendar-contracts';
import { HTTPException } from 'hono/http-exception';
import type { CalendarRepository, StoredCalendar } from './calendar.repository';

export interface CalendarServiceOptions {
  calendars: CalendarRepository;
}

/**
 * An owner's calendars. Who else reaches them is the core's business (its shares): a calendar
 * of another owner is indistinguishable from none.
 */
export function createCalendarService({ calendars }: CalendarServiceOptions) {
  function getCalendar(ownerId: string, calendarId: string): StoredCalendar {
    const calendar = calendars.findOwned(ownerId, calendarId);
    if (!calendar) throw new HTTPException(404, { message: 'Calendar not found.' });
    return calendar;
  }

  return {
    getCalendar,

    list(ownerId: string): StoredCalendar[] {
      return calendars.listOwned(ownerId);
    },

    create(ownerId: string, fields: CalendarFields): StoredCalendar {
      return calendars.create(ownerId, fields);
    },

    update(ownerId: string, calendarId: string, fields: CalendarFields): StoredCalendar {
      getCalendar(ownerId, calendarId);
      calendars.update(calendarId, fields);
      return getCalendar(ownerId, calendarId);
    },

    /** Its events go with it (the core drops the shares). */
    delete(ownerId: string, calendarId: string): void {
      getCalendar(ownerId, calendarId);
      calendars.delete(calendarId);
    },

    /** The account is gone: its calendars go, with their events. */
    deleteAllOf(ownerId: string): void {
      calendars.deleteOwnedBy(ownerId);
    },
  };
}

export type CalendarService = ReturnType<typeof createCalendarService>;
