import { randomUUID } from 'node:crypto';
import type { CalendarColor } from '@ismou-workspace/calendar-contracts';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** A named, coloured set of events of one owner (`calendar.calendar`). */
export const calendars = sqliteTable(
  'calendars',
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    /** Account id (OIDC `sub`) of the owner. */
    ownerId: text().notNull(),
    name: text().notNull(),
    color: text().$type<CalendarColor>().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('calendars_owner_id_index').on(table.ownerId)],
);
