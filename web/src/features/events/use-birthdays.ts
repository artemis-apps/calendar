import { useHasPermission } from '@ismou-workspace/app-react';
import { CONTACT_TYPE_ID, ContactSchema } from '@ismou-workspace/contacts-contracts';
import { type ProviderSummary, typePermission } from '@ismou-workspace/contracts';
import { useMemo } from 'react';
import { useMessages } from '../../translations';
import { useValidEntities } from '../entities/use-valid-entities';
import type { DateRange } from '../views/calendar-range';
import { type BirthdayOccurrence, birthdayOccurrences, contactName } from './occurrences';
import { VIEWER_TIME_ZONE } from './use-events';

/** The birthdays calendar: its occurrences in the range, once it can be read at all. */
export interface Birthdays {
  /**
   * `unavailable` without `contacts.contact:read`, or when no provider of contacts answers;
   * `none` when the account has no contacts; `loading` until the contacts come.
   */
  status: 'available' | 'none' | 'unavailable' | 'loading';
  occurrences: BirthdayOccurrence[];
  /** The providers of the contacts: where a birthday is changed. */
  providers: ProviderSummary[];
}

/**
 * The birthdays of the account's contacts, from every provider, as all-day events every year in
 * the viewer's time zone. Not stored: built from the contacts each time.
 */
export function useBirthdays(range: DateRange): Birthdays {
  const t = useMessages();
  const canRead = useHasPermission(typePermission(CONTACT_TYPE_ID, 'read'));
  const contacts = useValidEntities(CONTACT_TYPE_ID, ContactSchema, {}, { enabled: canRead });
  const { from, to } = range;
  return useMemo((): Birthdays => {
    const providers = contacts.data?.providers ?? [];
    if (!canRead || contacts.isError) return { status: 'unavailable', occurrences: [], providers };
    if (!contacts.data) return { status: 'loading', occurrences: [], providers };
    if (!providers.some((provider) => provider.available)) {
      return { status: 'unavailable', occurrences: [], providers };
    }
    if (contacts.data.entities.length === 0) return { status: 'none', occurrences: [], providers };
    return {
      status: 'available',
      providers,
      occurrences: birthdayOccurrences(
        contacts.data.entities,
        { from, to },
        VIEWER_TIME_ZONE,
        (contact) => t.birthdays.title(contactName(contact)),
      ),
    };
  }, [canRead, contacts.isError, contacts.data, from, to, t]);
}
