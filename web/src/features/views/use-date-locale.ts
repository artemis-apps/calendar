import type { Locale } from '@ismou-workspace/contracts';
import { useLocale } from '@ismou-workspace/translations/react';
import type { Locale as DateLocale } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

const DATE_LOCALES: Record<Locale, DateLocale> = { en: enUS, fr };

/** The `date-fns` locale of the language spoken here: day and month names, times. */
export function useDateLocale(): DateLocale {
  return DATE_LOCALES[useLocale()];
}
