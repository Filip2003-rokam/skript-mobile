import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Avatar } from '../ui/Avatar';
import { Card } from '../ui/Card';
import { colors, fontSize, fonts, space } from '../../constants/theme';
import { dueStatus, type DueTone } from '../../lib/format/date';
import type { ContactListItem } from '../../lib/services/contactService';
import { t } from '../../lib/i18n';

const toneColor: Record<DueTone, string> = {
  overdue: colors.destructive,
  today: colors.ink,
  soon: colors.text2,
  sent: colors.ok,
};

export function FollowStatus({ iso, done }: { iso: string | null; done: boolean }) {
  const status = dueStatus(iso, done);
  if (!status) return null;
  return (
    <View style={styles.status}>
      {status.tone === 'sent' ? <Feather name="check" size={fontSize.fs11} color={colors.ok} /> : null}
      <Text
        numberOfLines={1}
        style={[
          styles.statusText,
          { color: toneColor[status.tone] },
          status.tone === 'today' && styles.statusToday,
        ]}
      >
        {status.label}
      </Text>
    </View>
  );
}

export function PersonCard({
  contact,
  showEvent = false,
  status = 'end',
  right,
  onPress,
}: {
  contact: ContactListItem;
  showEvent?: boolean;
  status?: 'end' | 'row';
  right?: ReactNode;
  onPress: () => void;
}) {
  const follow = <FollowStatus iso={contact.followUpDate} done={contact.followUpDone} />;
  const work = [contact.jobTitle, contact.company].filter(Boolean).join(' · ');
  // Kao kartica kontakta na webu (/moj, Ljudi): avatar, ime, „pozicija · firma“, „Upoznati na …“, status desno gore.
  return (
    <Card variant="surface" onPress={onPress} style={styles.card}>
      <Avatar name={contact.fullName} size={40} />
      <View style={styles.identity}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={styles.name}>{contact.fullName}</Text>
          {status === 'end' ? follow : null}
        </View>
        {work ? <Text numberOfLines={1} style={styles.meta}>{work}</Text> : null}
        {showEvent && contact.eventName ? <Text numberOfLines={1} style={styles.meta}>{t('mySkript.metAt', { eventName: contact.eventName })}</Text> : null}
        {status === 'row' ? follow : null}
      </View>
      {right}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.gap,
    padding: space.card,
  },
  identity: { flex: 1, minWidth: space.none, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.textMuted },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.tight, flexShrink: 1 },
  statusText: { fontFamily: fonts.medium, fontSize: fontSize.fs12 },
  statusToday: { fontFamily: fonts.semibold, color: colors.ink },
});
