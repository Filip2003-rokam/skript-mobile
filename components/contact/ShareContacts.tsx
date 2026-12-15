import { useState } from 'react';
import { Share } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { colors, size } from '../../constants/theme';
import { contactsAsText } from '../../lib/contactShare';
import { getContactsForShare } from '../../lib/services/contactService';
import { t } from '../../lib/i18n';

export async function shareContactIds(ids: string[]): Promise<void> {
  const contacts = await getContactsForShare(ids);
  const title = t('contacts.shareTitle', { count: contacts.length });
  await Share.share({ title, message: contactsAsText(contacts) }, { subject: title });
}

// Deli kontakte koji su trenutno u listi (pretraga i filter važe) kroz sistemski meni telefona. Skript ništa ne šalje sam.
export function ShareContacts({ ids, onError }: { ids: string[]; onError: (message: string | null) => void }) {
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    onError(null);
    try {
      await shareContactIds(ids);
    } catch {
      onError(t('contacts.shareFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="icon" accessibilityLabel={t('contacts.share')} disabled={busy || ids.length === 0} loading={busy} onPress={() => void share()}>
      <Feather name="share" size={size.iconMd} color={colors.ink} />
    </Button>
  );
}
