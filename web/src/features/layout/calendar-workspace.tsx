import { entityKey } from '@ismou-workspace/app-react';
import type { Calendar, CalendarColor } from '@ismou-workspace/calendar-contracts';
import type { EntityList, ProviderSummary } from '@ismou-workspace/contracts';
import * as React from 'react';
import { CalendarDialog } from '../calendars/calendar-dialog';
import { CalendarShareDialog } from '../calendars/calendar-share-dialog';
import { DeleteCalendarDialog } from '../calendars/delete-calendar-dialog';
import { type CalendarAbilities, useCalendarAbilities } from '../calendars/use-calendar-abilities';
import { useCalendarList, useHiddenCalendars } from '../calendars/use-calendars';
import { BirthdayDialog } from '../events/birthday-dialog';
import { EventDialog } from '../events/event-dialog';
import {
  type BirthdayOccurrence,
  type CalendarEntity,
  type EventOccurrence,
  type Occurrence,
  UNLISTED_CALENDAR_COLOR,
} from '../events/occurrences';
import { type Birthdays, useBirthdays } from '../events/use-birthdays';
import { useEventList } from '../events/use-events';
import { useShownRange } from '../views/use-shown-range';

/** What a dialog of the calendar is opened for. */
export type CalendarDialogState =
  | { kind: 'new-event'; start: Date; allDay: boolean }
  | { kind: 'event'; occurrence: EventOccurrence }
  | { kind: 'birthday'; occurrence: BirthdayOccurrence }
  | { kind: 'new-calendar'; providerId: string }
  | { kind: 'edit-calendar'; calendar: CalendarEntity }
  | { kind: 'share-calendar'; calendar: CalendarEntity }
  | { kind: 'delete-calendar'; calendar: CalendarEntity };

interface CalendarWorkspaceValue {
  /** The calendars of every provider, and those providers; `undefined` while loading. */
  calendarList: EntityList<Calendar> | undefined;
  calendarError: Error | null;
  /** The providers of events (what each implements), from the shown range's list. */
  eventProviders: readonly ProviderSummary[];
  /** The birthdays of the shown range. */
  birthdays: Birthdays;
  abilities: CalendarAbilities;
  /** The colour of a calendar, by `entityKey`. */
  colorOf: (calendarKey: string | undefined) => CalendarColor;
  /** The calendars hidden, by `entityKey` (and `BIRTHDAYS_KEY`). */
  hidden: ReadonlySet<string>;
  toggleHidden: (key: string) => void;
  open: (dialog: CalendarDialogState) => void;
  /** Opens what an occurrence is: its event, or a birthday. */
  openOccurrence: (occurrence: Occurrence) => void;
}

const CalendarWorkspaceContext = React.createContext<CalendarWorkspaceValue | undefined>(undefined);

export function useCalendarWorkspace(): CalendarWorkspaceValue {
  const workspace = React.useContext(CalendarWorkspaceContext);
  if (!workspace) throw new Error('useCalendarWorkspace must be used inside CalendarWorkspace.');
  return workspace;
}

const NO_PROVIDERS: readonly ProviderSummary[] = [];

/**
 * What the sidebar and the views share: the calendars of every provider, the providers of
 * events, the birthdays, which calendars are hidden, and the open dialog. The dialogs are
 * rendered once, here.
 */
export function CalendarWorkspace({ children }: { children: React.ReactNode }) {
  const calendars = useCalendarList();
  const range = useShownRange();
  const eventProviders = useEventList(range).data?.providers ?? NO_PROVIDERS;
  const birthdays = useBirthdays(range);
  const abilities = useCalendarAbilities(calendars.data?.providers ?? NO_PROVIDERS, eventProviders);
  const { hidden, toggle } = useHiddenCalendars();
  const [dialog, setDialog] = React.useState<CalendarDialogState>();

  const value = React.useMemo<CalendarWorkspaceValue>(() => {
    const colors = new Map(
      calendars.data?.entities.map((calendar) => [entityKey(calendar), calendar.data.color]),
    );
    return {
      calendarList: calendars.data,
      calendarError: calendars.error,
      eventProviders,
      birthdays,
      abilities,
      colorOf: (calendarKey) => (calendarKey && colors.get(calendarKey)) || UNLISTED_CALENDAR_COLOR,
      hidden,
      toggleHidden: toggle,
      open: setDialog,
      openOccurrence: (occurrence) =>
        setDialog(
          occurrence.kind === 'birthday'
            ? { kind: 'birthday', occurrence }
            : { kind: 'event', occurrence },
        ),
    };
  }, [calendars.data, calendars.error, eventProviders, birthdays, abilities, hidden, toggle]);

  const close = (open: boolean) => !open && setDialog(undefined);

  return (
    <CalendarWorkspaceContext.Provider value={value}>
      {children}
      {(dialog?.kind === 'new-event' || dialog?.kind === 'event') && (
        <EventDialog
          open
          onOpenChange={close}
          occurrence={dialog.kind === 'event' ? dialog.occurrence : undefined}
          start={dialog.kind === 'new-event' ? dialog.start : undefined}
          allDay={dialog.kind === 'new-event' ? dialog.allDay : false}
        />
      )}
      {dialog?.kind === 'birthday' && (
        <BirthdayDialog occurrence={dialog.occurrence} open onOpenChange={close} />
      )}
      {dialog?.kind === 'new-calendar' && (
        <CalendarDialog open onOpenChange={close} providerId={dialog.providerId} />
      )}
      {dialog?.kind === 'edit-calendar' && (
        <CalendarDialog open onOpenChange={close} calendar={dialog.calendar} />
      )}
      {dialog?.kind === 'share-calendar' && (
        <CalendarShareDialog calendar={dialog.calendar} open onOpenChange={close} />
      )}
      {dialog?.kind === 'delete-calendar' && (
        <DeleteCalendarDialog calendar={dialog.calendar} open onOpenChange={close} />
      )}
    </CalendarWorkspaceContext.Provider>
  );
}
