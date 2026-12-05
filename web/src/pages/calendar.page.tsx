import { useHasPermission } from '@ismou-workspace/app-react';
import { EVENT_TYPE_ID } from '@ismou-workspace/calendar-contracts';
import { typePermission } from '@ismou-workspace/contracts';
import {
  Button,
  ErrorAlert,
  Fab,
  Inline,
  PageHeader,
  Panel,
  SegmentedControl,
  Skeleton,
} from '@ismou-workspace/ui';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { setHours, startOfDay } from 'date-fns';
import { useMemo } from 'react';
import {
  BIRTHDAYS_KEY,
  calendarKeyOf,
  eventOccurrences,
  type Occurrence,
} from '../features/events/occurrences';
import { useEventList } from '../features/events/use-events';
import { useCalendarWorkspace } from '../features/layout/calendar-workspace';
import {
  CALENDAR_VIEWS,
  type CalendarView,
  rangeOf,
  stepOf,
  titleOf,
} from '../features/views/calendar-range';
import { AgendaView, MonthView, TimeView } from '../features/views/calendar-views';
import { useCalendarLocation } from '../features/views/use-calendar-location';
import { useDateLocale } from '../features/views/use-date-locale';
import { useMessages } from '../translations';

/**
 * The calendar: the events of the shown calendars of every provider, and the birthdays, in the
 * view chosen (month, week, day or agenda), around the date of the URL.
 */
export function CalendarPage() {
  const t = useMessages();
  const locale = useDateLocale();
  const canWrite = useHasPermission(typePermission(EVENT_TYPE_ID, 'write'));
  const { view, date, go } = useCalendarLocation();
  const viewOptions = CALENDAR_VIEWS.map((option) => ({
    value: option,
    label: t.views.labels[option],
  }));
  const { hidden, open, colorOf, birthdays } = useCalendarWorkspace();
  const range = useMemo(() => rangeOf(view, date), [view, date]);
  const events = useEventList(range);

  const shown = useMemo<Occurrence[]>(
    () =>
      [
        ...eventOccurrences(
          (events.data?.entities ?? []).filter((event) => {
            const calendarKey = calendarKeyOf(event);
            return !calendarKey || !hidden.has(calendarKey);
          }),
          range,
          colorOf,
        ),
        ...(hidden.has(BIRTHDAYS_KEY) ? [] : birthdays.occurrences),
      ].sort((left, right) => Date.parse(left.start) - Date.parse(right.start)),
    [events.data, birthdays.occurrences, hidden, range, colorOf],
  );

  function renderView() {
    if (events.isError && !events.data) {
      return <ErrorAlert title={t.views.loadFailed} error={events.error} />;
    }
    if (!events.data) return <Skeleton className="h-full w-full rounded-lg" />;
    if (view === 'month') return <MonthView range={range} occurrences={shown} />;
    if (view === 'agenda') return <AgendaView range={range} occurrences={shown} />;
    return <TimeView range={range} occurrences={shown} />;
  }

  return (
    <Panel className="flex-1">
      <div className="flex h-full min-h-0 flex-col">
        <div className="shrink-0 px-(--frame-gutter) pt-8 pb-6">
          <PageHeader
            title={titleOf(view, date, locale)}
            actions={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => go({ date: startOfDay(new Date()) })}
                >
                  {t.views.today}
                </Button>
                <Inline gap="xs">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.common.previous}
                    title={t.common.previous}
                    onClick={() => go({ date: stepOf(view, date, -1) })}
                  >
                    <CaretLeftIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.common.next}
                    title={t.common.next}
                    onClick={() => go({ date: stepOf(view, date, 1) })}
                  >
                    <CaretRightIcon />
                  </Button>
                </Inline>
                <SegmentedControl<CalendarView>
                  label={t.views.view}
                  value={view}
                  onValueChange={(next) => go({ view: next })}
                  options={viewOptions}
                />
              </>
            }
          />
        </div>
        <div
          className={
            view === 'agenda'
              ? 'min-h-0 flex-1 overflow-y-auto px-(--frame-gutter) pb-28'
              : 'min-h-0 flex-1 px-(--frame-gutter) pb-6'
          }
        >
          {renderView()}
        </div>
      </div>
      {/* The grids create an event where they are clicked; the agenda has no slot to click. */}
      {canWrite && view === 'agenda' && (
        <Fab
          label={t.views.newEvent}
          extended
          onClick={() => open({ kind: 'new-event', start: setHours(date, 9), allDay: false })}
        />
      )}
    </Panel>
  );
}
