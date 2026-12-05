import { useAppSession, useEntityAbility } from '@ismou-workspace/app-react';
import {
  CALENDAR_TYPE_ID,
  calendarType,
  EVENT_TYPE_ID,
  eventType,
} from '@ismou-workspace/calendar-contracts';
import { type ProviderSummary, SHARE_PERMISSION, typePermission } from '@ismou-workspace/contracts';
import { useMemo } from 'react';
import type { CalendarEntity, EventEntity } from '../events/occurrences';
import { takesNewCalendars } from './calendar-groups';

/** What the account may do with calendars and events, provider by provider. */
export interface CalendarAbilities {
  /** `update` or `delete` of a calendar. */
  calendar: (calendar: CalendarEntity, operation: 'update' | 'delete') => boolean;
  /** Changing who it is shared with (anyone reaching it may see who has access). */
  shareCalendar: (calendar: CalendarEntity) => boolean;
  /** Creating events in it, or moving events there. */
  addEvents: (calendar: CalendarEntity) => boolean;
  /** A new calendar there. */
  createCalendarAt: (provider: ProviderSummary) => boolean;
  /** `update`, `delete` or `delete-occurrence` of an event. */
  event: (event: EventEntity, operation: string) => boolean;
}

/**
 * The account's abilities, from what each provider implements (its summary in the lists of
 * calendars and of events), what the account holds on each entity, and what the app received.
 */
export function useCalendarAbilities(
  calendarProviders: readonly ProviderSummary[],
  eventProviders: readonly ProviderSummary[],
): CalendarAbilities {
  const ability = useEntityAbility();
  const { permissions } = useAppSession();
  return useMemo(() => {
    const providerOf = (providers: readonly ProviderSummary[], providerId: string) =>
      providers.find((provider) => provider.id === providerId);
    return {
      calendar: (calendar, operation) =>
        ability(
          calendar,
          calendarType,
          providerOf(calendarProviders, calendar.providerId),
          operation,
        ),
      shareCalendar: (calendar) =>
        calendar.access.permissions.includes(SHARE_PERMISSION) &&
        permissions.includes(typePermission(CALENDAR_TYPE_ID, SHARE_PERMISSION)),
      // Permissions inherit by name: `write` on a calendar writes its events.
      addEvents: (calendar) =>
        ability(
          { type: EVENT_TYPE_ID, access: calendar.access },
          eventType,
          providerOf(eventProviders, calendar.providerId),
          'create',
        ),
      createCalendarAt: (provider) =>
        takesNewCalendars(provider) &&
        permissions.includes(typePermission(CALENDAR_TYPE_ID, 'write')),
      event: (event, operation) =>
        ability(event, eventType, providerOf(eventProviders, event.providerId), operation),
    };
  }, [ability, permissions, calendarProviders, eventProviders]);
}
