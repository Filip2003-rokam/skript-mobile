import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BySkriptPill } from './BySkriptPill';
import { EventExit } from './EventExit';
import { LanguageSwitch } from './LanguageSwitch';
import { useEventTheme } from './EventTheme';
import { colors, fontSize, fonts, radius, size, space, trackingTight } from '../../constants/theme';

type EventBannerProps = {
  name: string;
  label: string;
  coverUri?: string | null;
  logoUri?: string | null;
  /** Npr. zvonce za zahteve, levo od SR | EN. */
  extra?: ReactNode;
};

// Naslovna na početnoj i rekapu, kao components/branded/EventCoverBanner.tsx na webu:
// fotografija od ivice do ivice (bez nje boja eventa), gore „by Skript“ i SR | EN,
// dole logo, ime i datumi belim slovima. Levo gore je izlaz na Moj Skript.
export function EventBanner({ name, label, coverUri, logoUri, extra }: EventBannerProps) {
  const theme = useEventTheme();
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const photo = Boolean(coverUri) && !coverFailed;
  // Bez fotografije tekst stoji na boji eventa, pa mu boja zavisi od nje.
  const ink = photo ? colors.onPhoto : theme?.onAccent ?? colors.onPhoto;
  return (
    <View style={[styles.wrap, { backgroundColor: theme?.accent ?? colors.night }]}>
      {photo ? <Image source={{ uri: coverUri! }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setCoverFailed(true)} accessibilityIgnoresInvertColors /> : null}
      {photo ? <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.15)', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} pointerEvents="none" /> : null}
      <View style={styles.top}>
        <View style={styles.topLeft}>
          <EventExit />
          <BySkriptPill />
        </View>
        <View style={styles.topLeft}>
          {extra}
          <LanguageSwitch />
        </View>
      </View>
      <View style={styles.bottom}>
        {logoUri && !logoFailed ? (
          <Image source={{ uri: logoUri }} resizeMode="contain" style={styles.logo} onError={() => setLogoFailed(true)} accessibilityIgnoresInvertColors />
        ) : null}
        <View style={styles.text}>
          <Text accessibilityRole="header" numberOfLines={2} style={[styles.name, { color: ink }]}>{name}</Text>
          {label ? <Text numberOfLines={1} style={[styles.label, { color: ink, opacity: 0.85 }]}>{label}</Text> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: -space.edge,
    marginTop: -space.gap,
    minHeight: 150,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.tight * 2, paddingHorizontal: space.card, paddingTop: space.gap },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.card, paddingTop: space.card, paddingBottom: space.gap },
  logo: { width: 32, height: 32, padding: 2, borderRadius: 8, borderWidth: size.border, borderColor: colors.onPhotoDim, backgroundColor: colors.surface },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: fontSize.fs17, color: colors.onPhoto, letterSpacing: fontSize.fs17 * trackingTight },
  label: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.onPhotoDim },
});
