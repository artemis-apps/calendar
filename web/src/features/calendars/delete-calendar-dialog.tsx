import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorAlert,
} from '@ismou-workspace/ui';
import { useMessages } from '../../translations';
import type { CalendarEntity } from '../events/occurrences';
import { useDeleteCalendar } from './use-calendars';

export interface DeleteCalendarDialogProps {
  calendar: CalendarEntity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Deletes a calendar with every event in it, at its provider. */
export function DeleteCalendarDialog({ calendar, open, onOpenChange }: DeleteCalendarDialogProps) {
  const t = useMessages();
  const remove = useDeleteCalendar();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.calendars.delete.title(calendar.data.name)}</DialogTitle>
          <DialogDescription>{t.calendars.delete.description}</DialogDescription>
        </DialogHeader>
        <ErrorAlert title={t.calendars.delete.failed} error={remove.error} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t.common.cancel}</Button>
          </DialogClose>
          <Button
            variant="destructive"
            loading={remove.isPending}
            onClick={() => remove.mutate(calendar, { onSuccess: () => onOpenChange(false) })}
          >
            {t.calendars.delete.submit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
