import { TZDate } from '@date-fns/tz';
import type { InstantRange, OccurrenceTime } from './occurrences.ts';

/*
 * Birthdays are not stored as events: a calendar shows each person's birthday (a
 * `contacts.contact`'s, whoever provides it) as an all-day event every year.
 */

/** What a birthday is read from: a contact's data has it. */
export interface WithBirthday {
  /** `YYYY-MM-DD`; the year may be a guess, the month and day are what count. */
  birthday: string | null;
}

/** One year's birthday of someone, as a whole day of the viewer's time zone. */
export interface BirthdayOccurrence<Person extends WithBirthday> extends OccurrenceTime {
  person: Person;
  year: number;
}

/**
 * The birthdays of `people` overlapping `[from, to)`, each a whole day of `timeZone` (the
 * viewer's: a birthday is the same date everywhere), by start. February 29th falls on the
 * 28th in other years.
 */
export function birthdaysInRange<Person extends WithBirthday>(
  people: readonly Person[],
  { from, to }: InstantRange,
  timeZone: string,
): BirthdayOccurrence<Person>[] {
  const firstYear = new TZDate(from.getTime(), timeZone).getFullYear();
  const lastYear = new TZDate(to.getTime(), timeZone).getFullYear();
  const occurrences: BirthdayOccurrence<Person>[] = [];
  for (const person of people) {
    const [, month, day] = person.birthday?.split('-').map(Number) ?? [];
    if (!month || !day) continue;
    for (let year = firstYear; year <= lastYear; year++) {
      const leap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
      const date = month === 2 && day === 29 && !leap ? 28 : day;
      const start = new Date(new TZDate(year, month - 1, date, timeZone).getTime());
      const end = new Date(new TZDate(year, month - 1, date + 1, timeZone).getTime());
      if (start < to && end > from) occurrences.push({ person, year, start, end });
    }
  }
  return occurrences.sort((left, right) => left.start.getTime() - right.start.getTime());
}
