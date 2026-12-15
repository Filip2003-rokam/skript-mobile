import type { ReactNode } from 'react';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fontSize, fonts, radius, size, space, trackingTight } from '../../constants/theme';
import { SkriptMark } from './SkriptMark';
import { t } from '../../lib/i18n';

type EventCoverProps = {
  name: string;
  place: string;
  coverUri?: string | null;
  logoUri?: string | null;
  /** hero na početnoj. bar na ostalim tabovima, i skupi se na skrol. */
  variant?: 'hero' | 'bar';
  collapsed?: boolean;
  left?: ReactNode;
  right?: ReactNode;
};

// Isti ton kao colors.appBg, providan na vrhu fotografije.
const fade = ['rgba(246,246,244,0)', 'rgba(246,246,244,0.45)', colors.appBg] as const;

export function useCoverCollapse() {
  const [collapsed, setCollapsed] = useState(false);
  return { collapsed, onScroll: (y: number) => setCollapsed(y > size.nav) };
}

// Naslovna koja prelazi u pozadinu: logo u kartici, ime, mesto, pilula „by Skript“.
export function EventCover({ name, place, coverUri, logoUri, variant = 'hero', collapsed = false, left, right }: EventCoverProps) {
  const bar = variant === 'bar';
  const slim = bar && collapsed;
  const logo = slim ? size.avatar : bar ? size.avatarLg : size.logo;
  return (
    <View style={[styles.wrap, slim ? styles.slim : bar ? styles.bar : styles.hero]}>
      {coverUri && !slim ? <Image source={{ uri: coverUri }} style={styles.image} accessibilityIgnoresInvertColors /> : null}
      {coverUri && !slim ? <LinearGradient colors={[...fade]} style={StyleSheet.absoluteFill} pointerEvents="none" /> : null}
      <View style={styles.tools}>
        <View style={styles.slot}>{left}</View>
        {slim ? null : <ByPill />}
        <View style={[styles.slot, styles.slotEnd]}>{right}</View>
      </View>
      <View style={styles.identity}>
        {logoUri ? <Image source={{ uri: logoUri }} resizeMode="contain" style={[styles.logo, { width: logo, height: logo }]} /> : null}
        <View style={styles.text}>
          <Text numberOfLines={slim ? 1 : 2} style={[styles.name, bar && styles.nameBar, slim && styles.nameSlim]}>{name}</Text>
          {!slim && place ? <Text numberOfLines={1} style={styles.place}>{place}</Text> : null}
        </View>
      </View>
    </View>
  );
}

function ByPill() {
  return (
    <View style={styles.by}>
      <Text style={styles.byText}>{t('eventNav.by')}</Text>
      <SkriptMark size={fontSize.fs13} tone="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: -space.edge,
    marginTop: -space.gap,
    paddingHorizontal: space.edge,
    paddingTop: space.gap,
    paddingBottom: space.card,
    overflow: 'hidden',
    justifyContent: 'space-between',
    backgroundColor: colors.appBg,
  },
  hero: { minHeight: size.hero },
  bar: { minHeight: size.coverMin },
  slim: { minHeight: size.nav, paddingBottom: space.tight },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  tools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slot: { minWidth: size.buttonSm },
  slotEnd: { alignItems: 'flex-end' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  logo: { borderRadius: radius.logo, backgroundColor: colors.surface, borderWidth: size.border, borderColor: colors.surfaceBorder },
  text: { flex: 1, gap: space.tight / 2 },
  name: { fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  nameBar: { fontSize: fontSize.fs17, letterSpacing: fontSize.fs17 * trackingTight },
  nameSlim: { fontSize: fontSize.fs15, letterSpacing: fontSize.fs15 * trackingTight },
  place: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  by: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: size.chip,
    paddingHorizontal: space.gap,
    borderRadius: radius.pill,
    backgroundColor: colors.night,
  },
  byText: { fontFamily: fonts.medium, fontSize: fontSize.fs12, color: colors.nightInk },
});
