import {
  CALENDAR_TYPE_ID,
  type Calendar,
  type CalendarEvent,
  EVENT_TYPE_ID,
} from '@ismou-workspace/calendar-contracts';
import { CONTACT_TYPE_ID, type Contact, ContactSchema } from '@ismou-workspace/contacts-contracts';
import type { Account, EntityPointer, ProviderSummary } from '@ismou-workspace/contracts';
import type {
  CalendarEntity,
  ContactEntity,
  EventEntity,
} from '../../src/features/events/occurrences';

export const ADA: Account = {
  id: '0a7d3c52-6f1e-4b8a-9c2d-1e4f5a6b7c8d',
  name: 'Ada',
  email: 'ada@example.com',
  avatar: { kind: 'generated', seed: '0a7d3c52-6f1e-4b8a-9c2d-1e4f5a6b7c8d' },
};
export const GRACE: Account = {
  id: '5b9e1f37-2c4d-4e6f-8a1b-3c5d7e9f0a2b',
  name: 'Grace',
  email: 'grace@example.com',
  avatar: { kind: 'generated', seed: '5b9e1f37-2c4d-4e6f-8a1b-3c5d7e9f0a2b' },
};

const ALL = ['read', 'write', 'share'];
const STANDARD = ['list', 'read', 'create', 'update', 'delete'];

export function provider(
  id: string,
  name: string,
  overrides: Partial<ProviderSummary> = {},
): ProviderSummary {
  return {
    id,
    name,
    url: `http://${id}.test/`,
    iconUrl: `http://${id}.test/.well-known/ismou/icon.svg`,
    operations: STANDARD,
    available: true,
    consented: true,
    ...overrides,
  };
}

/** The calendar app itself, providing calendars (and events, with `delete-occurrence`). */
export const CALENDAR_APP = provider('calendar', 'Calendar');
export const CALENDAR_APP_EVENTS = provider('calendar', 'Calendar', {
  operations: [...STANDARD, 'delete-occurrence'],
});
/** A Google bridge: no `delete-occurrence`. */
export const GOOGLE = provider('google', 'Google');

interface Access {
  ownerId?: string;
  permissions?: string[];
  via?: EntityPointer | null;
}

export function calendar(
  id: string,
  name: string,
  {
    providerId = 'calendar',
    ownerId = ADA.id,
    permissions = ALL,
    via = null,
  }: Access & {
    providerId?: string;
  } = {},
  color: Calendar['color'] = 'blue',
): CalendarEntity {
  return {
    type: CALENDAR_TYPE_ID,
    providerId,
    ownerId,
    id,
    parent: null,
    url: null,
    createdAt: null,
    updatedAt: null,
    data: { name, color },
    access: { permissions, via },
  };
}

export const MEETING: CalendarEvent = {
  title: 'Planning',
  description: null,
  location: null,
  allDay: false,
  start: '2026-06-17T07:00:00.000Z',
  end: '2026-06-17T08:00:00.000Z',
  timeZone: 'Europe/Paris',
  recurrence: null,
  exceptions: [],
  createdBy: { accountId: ADA.id, appId: 'calendar' },
};

export function event(
  id: string,
  inCalendar: CalendarEntity,
  data: Partial<CalendarEvent> = {},
  access: Access = {},
): EventEntity {
  return {
    type: EVENT_TYPE_ID,
    providerId: inCalendar.providerId,
    ownerId: inCalendar.ownerId,
    id,
    parent: { type: CALENDAR_TYPE_ID, id: inCalendar.id },
    url: `http://${inCalendar.providerId}.test/?date=2026-06-17`,
    createdAt: null,
    updatedAt: null,
    data: { ...MEETING, ...data },
    access: {
      permissions: access.permissions ?? inCalendar.access.permissions,
      via: access.via ?? inCalendar.access.via,
    },
  };
}

export function contact(id: string, firstName: string, birthday: string | null): ContactEntity {
  // Version 1's fields: the schema gives the rest their defaults.
  const data: Contact = ContactSchema.parse({
    firstName,
    lastName: '',
    email: null,
    phone: null,
    company: null,
    birthday,
    avatar: { kind: 'generated', seed: '9c0b8a7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d' },
    createdBy: { accountId: ADA.id, appId: 'contacts' },
  });
  return {
    type: CONTACT_TYPE_ID,
    providerId: 'contacts',
    ownerId: ADA.id,
    id,
    parent: null,
    url: `http://contact.test/contacts/${id}`,
    createdAt: null,
    updatedAt: null,
    data,
    access: { permissions: ALL, via: null },
  };
}
