import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { colors, fontSize, fonts, radius, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

export type VoicePhase = 'idle' | 'recording' | 'processing' | 'denied' | 'error';

type VoiceStageProps = {
  phase: VoicePhase;
  seconds: number;
  limit: number;
  message: string | null;
  onStart: () => void;
  onStop: () => void;
};

const ring = 168;

// Velik prikaz snimanja za mikrofon na traci: ceo ekran je snimač, pa se odmah vidi da Skript sluša.
export function VoiceStage({ phase, seconds, limit, message, onStart, onStop }: VoiceStageProps) {
  const [pulse] = useState(() => new Animated.Value(0));
  const recording = phase === 'recording';

  useEffect(() => {
    if (!recording) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [recording, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  const fade = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const left = Math.max(0, limit - seconds);

  if (phase === 'processing') {
    return (
      <View style={styles.stage}>
        <View style={[styles.circle, styles.circleIdle]}>
          <ActivityIndicator size="large" color={colors.ink} />
        </View>
        <Text style={styles.big}>{t('voice.processing')}</Text>
        <Text style={styles.hint}>{t('voice.processingHint')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.stage}>
      <View style={styles.circleWrap}>
        {recording ? <Animated.View style={[styles.halo, { opacity: fade, transform: [{ scale }] }]} /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recording ? t('voice.stop') : t('voice.record')}
          onPress={recording ? onStop : onStart}
          style={({ pressed }) => [styles.circle, recording ? styles.circleLive : styles.circleIdle, pressed && styles.pressed]}
        >
          <Feather name={recording ? 'square' : 'mic'} size={recording ? 44 : 56} color={recording ? colors.onInk : colors.ink} />
        </Pressable>
      </View>
      {recording ? (
        <>
          <Text style={styles.timer}>0:{String(seconds).padStart(2, '0')}</Text>
          <Text style={styles.big}>{t('voice.listening')}</Text>
          <Text style={styles.hint}>{t('voice.sayHint')}</Text>
          <Text style={styles.meta}>{t('voice.secondsLeft', { count: left })}</Text>
          <Button label={t('voice.done')} onPress={onStop} style={styles.done}>
            <Feather name="check" size={20} color={colors.onInk} />
          </Button>
        </>
      ) : (
        <>
          <Text style={styles.big}>{t('voice.tapToTalk')}</Text>
          <Text style={styles.hint}>{t('voice.sayHint')}</Text>
          {phase === 'denied' ? (
            <>
              <Text style={styles.error}>{t('voice.noMic')}</Text>
              <Button label={t('camera.openSettings')} size="sm" variant="ghost" onPress={() => void Linking.openSettings()} />
            </>
          ) : null}
          {phase === 'error' && message ? <Text style={styles.error}>{message}</Text> : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', gap: space.gap, paddingVertical: space.edge * 2 },
  circleWrap: { width: ring * 1.4, height: ring * 1.4, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: ring, height: ring, borderRadius: radius.pill, backgroundColor: colors.live },
  circle: { width: ring, height: ring, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  circleIdle: { backgroundColor: colors.skriptYellow },
  circleLive: { backgroundColor: colors.live },
  pressed: { transform: [{ scale: 0.96 }] },
  timer: { fontFamily: fonts.bold, fontSize: fontSize.fs30, color: colors.ink, fontVariant: ['tabular-nums'] },
  big: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink, textAlign: 'center' },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.text2, textAlign: 'center', paddingHorizontal: space.edge },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.textMuted },
  done: { alignSelf: 'stretch', marginTop: space.gap },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive, textAlign: 'center' },
});
