import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Avatar } from '../ui/Avatar';
import { Card } from '../ui/Card';
import { colors, fontSize, fonts, pressScaleSurface, radius, size, space, trackingTight } from '../../constants/theme';
import type { Contact } from '../../lib/services/contactService';
import { t } from '../../lib/i18n';

function linkUrl(value: string) {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

// Ko je osoba i gde ste se upoznali, sa mejlom, telefonom i LinkedIn-om na koje se tapne.
export function ContactFacts({ contact }: { contact: Contact }) {
  const role = [contact.jobTitle, contact.company].filter(Boolean).join(' · ');
  const email = contact.email?.trim();
  const phone = contact.phone?.trim();
  const linkedin = contact.linkedinUrl?.trim();
  return (
    <Card variant="surface" style={styles.card}>
      <View style={styles.head}>
        <Avatar name={contact.fullName} size={size.avatarLg} />
        <View style={styles.identity}>
          <Text style={styles.name}>{contact.fullName}</Text>
          {role ? <Text style={styles.role}>{role}</Text> : null}
          {contact.eventName ? <Text style={styles.event}>{t('contact.metAt', { event: contact.eventName })}</Text> : null}
        </View>
      </View>
      {email || phone || linkedin ? (
        <View style={styles.links}>
          {email ? <LinkRow icon="mail" text={email} onPress={() => void Linking.openURL(`mailto:${email}`)} /> : null}
          {phone ? <LinkRow icon="phone" text={phone} onPress={() => void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)} /> : null}
          {linkedin ? <LinkRow icon="linkedin" text={linkedin} onPress={() => void Linking.openURL(linkUrl(linkedin))} /> : null}
        </View>
      ) : (
        <Text style={styles.event}>{t('contact.noReach')}</Text>
      )}
    </Card>
  );
}

function LinkRow({ icon, text, onPress }: { icon: 'mail' | 'phone' | 'linkedin'; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [styles.link, pressed && { transform: [{ scale: pressScaleSurface }] }]}>
      <Feather name={icon} size={size.iconSm} color={colors.ink} />
      <Text numberOfLines={1} style={styles.linkText}>{text}</Text>
      <Feather name="arrow-up-right" size={size.iconSm} color={colors.text3} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  identity: { flex: 1, minWidth: space.none, gap: space.tight / 2 },
  name: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  role: { fontFamily: fonts.medium, fontSize: fontSize.fs15, color: colors.ink },
  event: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  links: { gap: space.tight },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    minHeight: size.buttonSm,
    paddingHorizontal: space.gap,
    borderRadius: radius.control,
    backgroundColor: colors.fillSubtle,
  },
  linkText: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
});
