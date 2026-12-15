import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Avatar } from '../ui/Avatar';
import { Card } from '../ui/Card';
import { colors, fontSize, fonts, space } from '../../constants/theme';
import { dueStatus, type DueTone } from '../../lib/format/date';
import type { ContactListItem } from '../../lib/services/contactService';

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
  return (
    <Card variant="surface" onPress={onPress} style={styles.card}>
      <Avatar name={contact.fullName} />
      <View style={styles.identity}>
        <Text numberOfLines={1} style={styles.name}>{contact.fullName}</Text>
        {contact.company ? <Text numberOfLines={1} style={styles.meta}>{contact.company}</Text> : null}
        {showEvent && contact.eventName ? <Text numberOfLines={1} style={styles.meta}>{contact.eventName}</Text> : null}
        {status === 'row' ? follow : null}
      </View>
      {status === 'end' ? follow : null}
      {right}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    paddingHorizontal: space.gap,
    paddingVertical: space.tight * 2,
  },
  identity: { flex: 1, minWidth: space.none, gap: space.tight / 2 },
  name: { fontFamily: fonts.bold, fontSize: fontSize.fs13, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.tight, flexShrink: 1 },
  statusText: { fontFamily: fonts.medium, fontSize: fontSize.fs12 },
  statusToday: { fontFamily: fonts.semibold, color: colors.ink },
});
