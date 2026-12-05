import { capitalize } from '@ismou-workspace/translations';
import {
  AppLogo,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EntityAvatar,
  Identity,
} from '@ismou-workspace/ui';
import { format } from 'date-fns';
import { useMessages } from '../../translations';
import { useCalendarWorkspace } from '../layout/calendar-workspace';
import { useDateLocale } from '../views/use-date-locale';
import { type BirthdayOccurrence, type ContactEntity, contactName } from './occurrences';

export interface BirthdayDialogProps {
  occurrence: BirthdayOccurrence;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ContactIdentity({ contact }: { contact: ContactEntity }) {
  const { avatar } = contact.data;
  return (
    <Identity
      media={
        <EntityAvatar
          name={avatar.kind === 'generated' ? avatar.seed : contact.id}
          imageUrl={avatar.kind === 'file' ? avatar.url : undefined}
        />
      }
      title={contactName(contact)}
    />
  );
}

/** A contact's birthday: read-only, kept by the app providing the contact. */
export function BirthdayDialog({ occurrence, open, onOpenChange }: BirthdayDialogProps) {
  const t = useMessages();
  const locale = useDateLocale();
  const { birthdays } = useCalendarWorkspace();
  const { contact } = occurrence;
  const provider = birthdays.providers.find((candidate) => candidate.id === contact.providerId);
  const providerName = provider?.name ?? contact.providerId;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{occurrence.title}</DialogTitle>
          <DialogDescription>
            {t.birthdays.description(
              capitalize(
                format(new Date(occurrence.start), 'EEEE d MMMM yyyy', { locale }),
                locale.code ?? 'en',
              ),
              providerName,
            )}
          </DialogDescription>
        </DialogHeader>
        <ContactIdentity contact={contact} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t.common.close}</Button>
          </DialogClose>
          {contact.url && (
            <Button asChild>
              <a href={contact.url}>
                {provider && <AppLogo src={provider.iconUrl} name={provider.name} size="xs" />}
                {t.birthdays.open(providerName)}
              </a>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
