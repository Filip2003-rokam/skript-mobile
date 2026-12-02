import { toDisplayDate } from './contactDates';
import { t } from './i18n';

export type ShareableContact = {
  fullName: string;
  jobTitle: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  note: string | null;
  followUpDate: string | null;
  followUpDone: boolean;
  eventName: string | null;
};

function line(parts: (string | null)[]): string {
  return parts.map((part) => part?.trim()).filter(Boolean).join(' · ');
}

// Spisak kontakata kao običan tekst, za mejl, poruku ili beleške. Prazna polja se preskaču.
export function contactsAsText(contacts: ShareableContact[]): string {
  const blocks = contacts.map((contact) => {
    const date = contact.followUpDone ? '' : toDisplayDate(contact.followUpDate);
    return [
      contact.fullName.trim(),
      line([contact.jobTitle, contact.company]),
      line([contact.email, contact.phone]),
      contact.linkedinUrl?.trim() ?? '',
      contact.note?.trim() ? `${t('fields.note')}: ${contact.note.trim()}` : '',
      date ? `${t('fields.followUp')}: ${date}` : '',
      contact.eventName?.trim() ?? '',
    ]
      .filter(Boolean)
      .join('\n');
  });
  return [t('contacts.shareTitle', { count: contacts.length }), ...blocks].join('\n\n');
}
