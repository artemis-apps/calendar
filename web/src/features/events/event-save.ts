import type { CalendarEntity, EventEntity } from './occurrences';

/** How an event lands in the calendar picked for it. */
export type EventSavePlan =
  /** A new event, created in that calendar. */
  | { kind: 'create' }
  /** Changed where it is, or moved to another calendar of its provider and owner (`parentId`). */
  | { kind: 'update'; parentId: string | undefined }
  /**
   * Where one call can't move it (another provider, owner or share): created there, then
   * deleted here (not atomic).
   */
  | { kind: 'recreate' };

/**
 * Whether the event can move to the calendar by an update: same provider and owner, reached
 * the same way (as their owner, or through one share holding both). A move goes through one
 * share: calendars shared apart can't be reached by a single call.
 */
function movesWithin(event: EventEntity, calendar: CalendarEntity): boolean {
  const eventVia = event.access.via;
  const calendarVia = calendar.access.via;
  return (
    event.providerId === calendar.providerId &&
    event.ownerId === calendar.ownerId &&
    eventVia?.type === calendarVia?.type &&
    eventVia?.id === calendarVia?.id
  );
}

export function eventSavePlan(
  event: EventEntity | undefined,
  calendar: CalendarEntity,
): EventSavePlan {
  if (!event) return { kind: 'create' };
  const sameCalendar =
    event.parent?.id === calendar.id &&
    event.providerId === calendar.providerId &&
    event.ownerId === calendar.ownerId;
  if (sameCalendar) {
    return { kind: 'update', parentId: undefined };
  }
  if (!movesWithin(event, calendar)) return { kind: 'recreate' };
  return { kind: 'update', parentId: calendar.id };
}

/** Whether the account may put the event in that calendar, given what each plan needs. */
export function canSaveIn(
  event: EventEntity | undefined,
  calendar: CalendarEntity,
  abilities: {
    addEvents: (calendar: CalendarEntity) => boolean;
    event: (event: EventEntity, operation: string) => boolean;
  },
): boolean {
  const plan = eventSavePlan(event, calendar);
  if (plan.kind === 'create') return abilities.addEvents(calendar);
  if (!event) return false;
  if (plan.kind === 'recreate')
    return abilities.addEvents(calendar) && abilities.event(event, 'delete');
  return (
    abilities.event(event, 'update') &&
    (plan.parentId === undefined || abilities.addEvents(calendar))
  );
}
