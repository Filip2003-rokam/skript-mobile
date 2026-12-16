import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BySkriptPill } from './BySkriptPill';
import { EventExit } from './EventExit';
import { LanguageSwitch } from './LanguageSwitch';
import { accentAlpha, useEventTheme } from './EventTheme';
import { colors, fontSize, fonts, radius, size, space, trackingTight } from '../../constants/theme';

type EventHeaderProps = {
  name: string;
  logoUri?: string | null;
  coverUri?: string | null;
};

// Vrh taba u event režimu, kao zaglavlje u src/components/AppShell.tsx na webu:
// logo, ime eventa, ispod pilula „by Skript“, desno SR | EN. Levo je izlaz na Moj Skript.
// Iza zaglavlja je blag sjaj u boji eventa i Skript žutoj (LiquidGlassShell na webu)
// i, kad postoji, bleda naslovna fotografija koja se gubi udesno (AgendaHeaderCover).
export function EventHeader({ name, logoUri, coverUri }: EventHeaderProps) {
  const theme = useEventTheme();
  const [logoFailed, setLogoFailed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const glow = theme ? accentAlpha(theme, 0.16) : 'rgba(255,225,77,0.16)';
  return (
    <View style={styles.wrap}>
      <View pointerEvents="none" style={styles.ambient}>
        <LinearGradient colors={[glow, 'rgba(255,225,77,0.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['rgba(246,246,244,0)', colors.appBg]} start={{ x: 0, y: 0.35 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      </View>
      {coverUri && !coverFailed ? (
        <View pointerEvents="none" style={styles.cover}>
          <Image source={{ uri: coverUri }} style={styles.coverImage} onError={() => setCoverFailed(true)} accessibilityIgnoresInvertColors />
          <LinearGradient
            colors={['rgba(246,246,244,0.92)', 'rgba(246,246,244,0.6)', 'rgba(246,246,244,0)']}
            locations={[0, 0.36, 0.68]}
            start={{ x: 0, y: 0.4 }}
            end={{ x: 1, y: 0.6 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient colors={['rgba(246,246,244,0)', colors.appBg]} start={{ x: 0, y: 0.55 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        </View>
      ) : null}
      <View style={styles.row}>
        <EventExit />
        {logoUri && !logoFailed ? (
          <Image source={{ uri: logoUri }} resizeMode="contain" style={styles.logo} onError={() => setLogoFailed(true)} accessibilityIgnoresInvertColors />
        ) : null}
        <View style={styles.text}>
          <Text accessibilityRole="header" numberOfLines={2} style={styles.name}>{name}</Text>
          <BySkriptPill />
        </View>
        <LanguageSwitch />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: -space.edge, marginTop: -space.gap, paddingHorizontal: space.edge, paddingTop: space.gap, paddingBottom: space.tight * 2 },
  ambient: { position: 'absolute', top: 0, left: 0, right: 0, height: 384 },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  coverImage: { width: '100%', height: '100%', opacity: 0.9 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  logo: {
    width: 40,
    height: 40,
    padding: space.tight,
    borderRadius: radius.logo,
    borderWidth: size.border,
    borderColor: colors.onPhotoDim,
    backgroundColor: colors.surface,
  },
  text: { flex: 1, gap: space.tight },
  name: { fontFamily: fonts.display, fontSize: fontSize.fs22, lineHeight: 26, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
});
