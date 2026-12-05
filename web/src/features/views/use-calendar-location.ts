import { isValid, parseISO, startOfDay } from 'date-fns';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { CALENDAR_WEB_PARAMS } from '../../app.paths';
import { type CalendarView, dateParam, parseCalendarView } from './calendar-range';

/** The view and the date the URL carries (`?view=week&date=2026-06-01`), and their setters. */
export function useCalendarLocation() {
  const [params, setParams] = useSearchParams();
  const view = parseCalendarView(params.get(CALENDAR_WEB_PARAMS.view));
  const dateText = params.get(CALENDAR_WEB_PARAMS.date);
  const date = useMemo(() => {
    const parsed = dateText ? parseISO(dateText) : undefined;
    return parsed && isValid(parsed) ? startOfDay(parsed) : startOfDay(new Date());
  }, [dateText]);

  const go = useCallback(
    (next: { view?: CalendarView; date?: Date }) =>
      setParams((current) => {
        const query = new URLSearchParams(current);
        const nextView = next.view ?? view;
        if (nextView === 'month') query.delete(CALENDAR_WEB_PARAMS.view);
        else query.set(CALENDAR_WEB_PARAMS.view, nextView);
        if (next.date) query.set(CALENDAR_WEB_PARAMS.date, dateParam(next.date));
        return query;
      }),
    [setParams, view],
  );

  return { view, date, go };
}
