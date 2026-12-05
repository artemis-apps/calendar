import {
  callEntityOperation,
  createEntity,
  deleteEntity,
  entityTarget,
  updateEntity,
} from '@ismou-workspace/app-react';
import {
  type CalendarEventInput,
  CalendarEventSchema,
  EVENT_OPERATIONS,
  EVENT_TYPE_ID,
  type OccurrenceDeletion,
} from '@ismou-workspace/calendar-contracts';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { useRefreshCalendars } from '../calendars/use-calendars';
import { useValidEntities } from '../entities/use-valid-entities';
import type { DateRange } from '../views/calendar-range';
import { eventSavePlan } from './event-save';
import type { CalendarEntity, EventEntity } from './occurrences';

/** The viewer's time zone: where new events are meant, and where birthdays fall. */
export const VIEWER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The events of every provider overlapping the range: series whole, expanded by the views. */
export function useEventList({ from, to }: DateRange) {
  return useValidEntities(EVENT_TYPE_ID, CalendarEventSchema, {
    params: { from: from.toISOString(), to: to.toISOString() },
  });
}

/** An event saved in a calendar: a new one, or `event` changed and maybe moved there. */
export interface EventSave {
  event?: EventEntity;
  calendar: CalendarEntity;
  input: CalendarEventInput;
}

/** The answers are not shown: the lists are refetched. */
const ANY = z.unknown();

async function saveEvent({ event, calendar, input }: EventSave): Promise<void> {
  const plan = eventSavePlan(event, calendar);
  const createInCalendar = () =>
    createEntity(
      {
        type: EVENT_TYPE_ID,
        providerId: calendar.providerId,
        parent: { ownerId: calendar.ownerId, id: calendar.id, via: calendar.access.via },
        body: input,
      },
      ANY,
    );
  if (plan.kind === 'create' || !event) {
    await createInCalendar();
  } else if (plan.kind === 'update') {
    await updateEntity(entityTarget(event), { body: input, parentId: plan.parentId }, ANY);
  } else {
    // Another provider: the series starts over there, without its removed occurrences.
    await createInCalendar();
    await deleteEntity(entityTarget(event));
  }
}

export function useSaveEvent() {
  const refresh = useRefreshCalendars();
  return useMutation({ mutationFn: saveEvent, onSettled: () => refresh() });
}

/** An event to delete, whole, or one of its occurrences (`start`). */
export interface EventDeletion {
  event: EventEntity;
  start?: string;
}

/**
 * Deletes an event, or one occurrence of a series where its provider implements it.
 * `onDeleted` runs before the refresh, which would otherwise show the dialog's event gone.
 */
export function useDeleteEvent({ onDeleted }: { onDeleted?: () => void } = {}) {
  const refresh = useRefreshCalendars();
  return useMutation({
    mutationFn: ({ event, start }: EventDeletion) =>
      start
        ? callEntityOperation(entityTarget(event), EVENT_OPERATIONS.deleteOccurrence, {
            body: { start } satisfies OccurrenceDeletion,
          })
        : deleteEntity(entityTarget(event)),
    onSuccess: () => onDeleted?.(),
    onSettled: () => refresh(),
  });
}
