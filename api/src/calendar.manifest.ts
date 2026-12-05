import { calendarType, eventType } from '@ismou-workspace/calendar-contracts';
import { contactType } from '@ismou-workspace/contacts-contracts';
import type { AppManifestDeclaration } from '@ismou-workspace/contracts';

export const calendarManifest: AppManifestDeclaration = {
  id: 'calendar',
  name: 'Calendar',
  description: 'Plan events, share calendars and keep your contacts’ birthdays in sight.',
  permissions: [
    'account:read',
    'directory:read',
    'calendar.calendar:read',
    'calendar.calendar:write',
    'calendar.calendar:share',
    'calendar.event:read',
    'calendar.event:write',
    'calendar.event:share',
    // Used only: the contacts' birthdays, from every provider.
    'contacts.contact:read',
  ],
  types: [calendarType, eventType, contactType],
};
