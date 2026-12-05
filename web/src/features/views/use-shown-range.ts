import { useMemo } from 'react';
import { type DateRange, rangeOf } from './calendar-range';
import { useCalendarLocation } from './use-calendar-location';

/** The range the views show, from the URL's view and date. */
export function useShownRange(): DateRange {
  const { view, date } = useCalendarLocation();
  return useMemo(() => rangeOf(view, date), [view, date]);
}
