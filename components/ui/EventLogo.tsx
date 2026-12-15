import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { SvgUri } from 'react-native-svg';
import { colors, fontSize, fonts, radius, shadow, size } from '../../constants/theme';
import { normalizeHex, onAccentColor } from '../../lib/web/color';

type EventLogoProps = {
  initials: string;
  source?: ImageSourcePropType;
  uri?: string | null;
  color?: string | null;
  small?: boolean;
  box?: number;
};

function uriFromSource(source?: ImageSourcePropType): string | null {
  if (!source || typeof source === 'number' || Array.isArray(source)) return null;
  const uri = 'uri' in source ? source.uri : undefined;
  return typeof uri === 'string' && uri.trim() ? uri : null;
}

function isSvgUri(uri: string): boolean {
  const path = uri.split('?')[0]?.toLowerCase() ?? '';
  return path.endsWith('.svg');
}

function lettersOf(initials: string): string {
  const compact = initials.replace(/\s+/g, '').slice(0, 2).toUpperCase();
  return compact || '?';
}

export function EventLogo({ initials, source, uri, color, small = false, box }: EventLogoProps) {
  const [failed, setFailed] = useState(false);
  const side = box ?? (small ? size.logoSm : size.logo);
  const letters = side > size.logo ? fontSize.fs30 : small ? fontSize.fs11 : fontSize.fs22;
  const href = uri?.trim() || uriFromSource(source);
  const brand = color ? normalizeHex(color) : null;
  const fill = brand ?? colors.ink;
  const ink = onAccentColor(fill);
  const svg = Boolean(href && isSvgUri(href));
  const showImage = Boolean(href) && !failed;

  useEffect(() => {
    setFailed(false);
  }, [href]);

  return (
    <View style={[styles.box, { width: side, height: side, backgroundColor: showImage ? colors.surface : fill }]}>
      {showImage && href && svg ? (
        <SvgUri width={side} height={side} uri={href} onError={() => setFailed(true)} />
      ) : null}
      {showImage && href && !svg ? (
        <Image source={source && !uri ? source : { uri: href }} style={styles.image} onError={() => setFailed(true)} />
      ) : null}
      {!showImage ? (
        <Text style={[styles.initials, { fontSize: letters, color: ink }]}>{lettersOf(initials)}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.logo,
    ...shadow.card,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    fontFamily: fonts.bold,
  },
});
