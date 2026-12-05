import { defineEntityType } from '@ismou-workspace/contracts';
import { z } from 'zod';

/*
 * `calendar.calendar`: a calendar, whoever provides it (the calendar app, a Google bridge). Its
 * events are `calendar.event`s whose parent it is: sharing a calendar shares its events, the
 * permissions inheriting by name.
 */

export const CALENDAR_TYPE_ID = 'calendar.calendar';

/** The colours a calendar can take: the palette of the design system. */
export const CALENDAR_COLORS = [
  'blue',
  'cyan',
  'green',
  'violet',
  'yellow',
  'orange',
  'red',
] as const;
export const CalendarColorSchema = z.enum(CALENDAR_COLORS);
export type CalendarColor = z.infer<typeof CalendarColorSchema>;

/** A calendar's data (its id, owner and dates are the envelope's). */
export const CalendarSchema = z.object({
  name: z.string(),
  color: CalendarColorSchema,
});

export type Calendar = z.infer<typeof CalendarSchema>;

/** Creating or changing a calendar (the body of `create` and `update`). */
export const CalendarInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  color: CalendarColorSchema,
});

export type CalendarInput = z.input<typeof CalendarInputSchema>;
export type CalendarFields = z.output<typeof CalendarInputSchema>;

export const calendarType = defineEntityType({
  id: CALENDAR_TYPE_ID,
  version: 1,
  parent: null,
  titleFields: ['name'],
  data: CalendarSchema,
  permissions: { read: null, write: 'read', share: 'read' },
  operations: { list: 'read', read: 'read', create: 'write', update: 'write', delete: 'write' },
  messages: {
    en: {
      name: 'Calendar',
      plural: 'Calendars',
      permissions: {
        read: { label: 'View calendars', description: 'See calendars and their events.' },
        write: {
          label: 'Edit calendars',
          description: 'Create, rename and delete calendars, and their events.',
        },
        share: { label: 'Share calendars', description: 'Share calendars with other people.' },
      },
      operations: {
        list: 'List calendars',
        read: 'View a calendar',
        create: 'Create calendars',
        update: 'Rename calendars',
        delete: 'Delete calendars',
      },
    },
    fr: {
      name: 'Agenda',
      plural: 'Agendas',
      permissions: {
        read: { label: 'Voir les agendas', description: 'Voir les agendas et leurs événements.' },
        write: {
          label: 'Modifier les agendas',
          description: 'Créer, renommer et supprimer des agendas, et leurs événements.',
        },
        share: {
          label: 'Partager les agendas',
          description: "Partager des agendas avec d'autres personnes.",
        },
      },
      operations: {
        list: 'Lister les agendas',
        read: 'Voir un agenda',
        create: 'Créer des agendas',
        update: 'Renommer des agendas',
        delete: 'Supprimer des agendas',
      },
    },
  },
});
