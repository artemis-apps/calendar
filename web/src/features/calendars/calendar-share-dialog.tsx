import { EntityShareDialog } from '@ismou-workspace/app-react';
import { useMessages } from '../../translations';
import type { CalendarEntity } from '../events/occurrences';
import { useRefreshCalendars } from './use-calendars';

export interface CalendarShareDialogProps {
  calendar: CalendarEntity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Who reaches a calendar, whatever its provider: sharing it shares every event in it. */
export function CalendarShareDialog({ calendar, open, onOpenChange }: CalendarShareDialogProps) {
  const t = useMessages().calendars.share;
  const refresh = useRefreshCalendars();
  return (
    <EntityShareDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.title(calendar.data.name)}
      description={t.description}
      entity={calendar}
      onChanged={refresh}
      onLeft={refresh}
    />
  );
}
