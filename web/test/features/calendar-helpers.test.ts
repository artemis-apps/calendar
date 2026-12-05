import type { CalendarEvent } from '@ismou-workspace/calendar-contracts';
import { describe, expect, it } from 'vitest';
import { eventInput, eventValues, newEventValues } from '../../src/features/events/event-form';
import {
  daysOf,
  happensOn,
  isAllDayLike,
  minutesWithin,
  rangeOf,
  stepOf,
} from '../../src/features/views/calendar-range';

const local = (text: string) => new Date(text);

const occurrence = (start: string, end: string, allDay = false) => ({
  allDay,
  start: local(start).toISOString(),
  end: local(end).toISOString(),
});

describe('calendar ranges', () => {
  it('covers six whole weeks from the Monday before the month', () => {
    const { from, to } = rangeOf('month', local('2026-06-17T12:00'));

    expect(from).toEqual(local('2026-06-01T00:00'));
    expect(daysOf({ from, to })).toHaveLength(42);
  });

  it('covers a week from Monday, and steps by the view', () => {
    expect(rangeOf('week', local('2026-06-17T12:00')).from).toEqual(local('2026-06-15T00:00'));
    expect(stepOf('month', local('2026-01-31T00:00'), 1)).toEqual(local('2026-02-28T00:00'));
    expect(stepOf('day', local('2026-06-17T00:00'), -1)).toEqual(local('2026-06-16T00:00'));
  });

  it('places occurrences on their days and hours', () => {
    const overnight = occurrence('2026-06-17T22:00', '2026-06-18T02:00');

    expect(happensOn(overnight, local('2026-06-17T00:00'))).toBe(true);
    expect(happensOn(overnight, local('2026-06-18T00:00'))).toBe(true);
    expect(minutesWithin(overnight, local('2026-06-18T00:00'))).toEqual({ start: 0, end: 120 });
    expect(isAllDayLike(overnight)).toBe(false);
    expect(isAllDayLike(occurrence('2026-06-17T00:00', '2026-06-19T00:00'))).toBe(true);
  });
});

describe('event form', () => {
  const values = {
    ...newEventValues(new Date(), 'calendar'),
    title: 'Planning',
    startDate: '2026-06-17',
    startTime: '09:00',
    endDate: '2026-06-17',
    endTime: '10:00',
  };

  it('turns a timed event into instants of its time zone', () => {
    expect(eventInput(values, 'Europe/Paris')).toMatchObject({
      title: 'Planning',
      start: '2026-06-17T07:00:00.000Z',
      end: '2026-06-17T08:00:00.000Z',
      timeZone: 'Europe/Paris',
      recurrence: null,
    });
    expect(eventInput(values, 'America/New_York').start).toBe('2026-06-17T13:00:00.000Z');
  });

  it('ends an all-day event the midnight after its last day, and shows it back in its zone', () => {
    const input = eventInput(
      {
        ...values,
        allDay: true,
        endDate: '2026-06-18',
        frequency: 'weekly',
        weekdays: ['MO'],
      },
      'Europe/Paris',
    );

    expect([input.start, input.end]).toEqual([
      '2026-06-16T22:00:00.000Z',
      '2026-06-18T22:00:00.000Z',
    ]);
    expect(input.recurrence).toMatchObject({ frequency: 'weekly', weekdays: ['MO'] });

    const event: CalendarEvent = {
      title: input.title,
      description: null,
      location: null,
      allDay: true,
      start: input.start,
      end: input.end,
      timeZone: 'Europe/Paris',
      recurrence: { frequency: 'weekly', interval: 1, weekdays: ['MO'], end: { kind: 'never' } },
      exceptions: [],
      createdBy: { accountId: 'a', appId: 'calendar' },
    };
    // Whatever the viewer's zone, the days are the event's.
    expect(eventValues(event, 'calendar')).toMatchObject({
      calendarKey: 'calendar',
      startDate: '2026-06-17',
      endDate: '2026-06-18',
    });
  });
});
