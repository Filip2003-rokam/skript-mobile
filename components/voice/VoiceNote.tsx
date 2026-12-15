import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { File } from 'expo-file-system';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { Button } from '../ui/Button';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { transcribeVoiceNote, type VoiceDraft } from '../../lib/services/voiceNoteService';
import { VoiceStage, type VoicePhase } from './VoiceStage';
import { t } from '../../lib/i18n';

const limitSeconds = 30;

type VoiceNoteProps<T> = {
  onResult: (result: T) => void;
  /** Šta se radi sa snimkom. Bez ovoga: glasovna beleška o osobi (transcribeVoiceNote). */
  process?: (audioBase64: string, mimeType: string) => Promise<T>;
  /** Event za koji važi glasovna beleška. Bez process, server proverava dodatak voice_notes. */
  eventId?: string | null;
  label?: string;
  autoStart?: boolean;
  /** Ceo ekran je snimač (mikrofon na traci). Bez ovoga: mala traka unutar kartice. */
  stage?: boolean;
};

// Samo snimač: snimi do 30 s, pošalje snimak funkciji voice-note i vrati rezultat roditelju.
// Isti snimač služi za belešku o osobi i za belešku sa predavanja (process).
export function VoiceNote<T = VoiceDraft>({ onResult, process, eventId, label, autoStart = false, stage = false }: VoiceNoteProps<T>) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const recordingRef = useRef(false);
  const busyRef = useRef(false);
  const finishRef = useRef<() => Promise<void>>(async () => {});

  // Uvek najnovija verzija; čita je efekat ispod kad snimanje stane (i samo od sebe posle 30 s).
  useEffect(() => {
    finishRef.current = async () => {
      if (busyRef.current) return;
      busyRef.current = true;
      setPhase('processing');
      setMessage(null);
      let uri = recorder.uri;
      try {
        if (recorder.getStatus().isRecording) await recorder.stop();
        uri = recorder.uri ?? recorder.getStatus().url;
        if (!uri) throw new Error(t('voice.empty'));
        const audio = await new File(uri).base64();
        if (!audio) throw new Error(t('voice.empty'));
        const mime = uri.endsWith('.webm') ? 'audio/webm' : uri.endsWith('.wav') ? 'audio/wav' : 'audio/mp4';
        const result = process ? await process(audio, mime) : ((await transcribeVoiceNote(audio, mime, eventId ?? '')) as T);
        setPhase('idle');
        onResult(result);
      } catch (cause) {
        setPhase('error');
        setMessage(cause instanceof Error && cause.message ? cause.message : t('voice.notProcessed'));
      } finally {
        if (uri) {
          try {
            new File(uri).delete();
          } catch {
            // Lokalni fajl je već nestao. Server ga nije čuvao.
          }
        }
        try {
          await setAudioModeAsync({ allowsRecording: false, allowsBackgroundRecording: false });
        } catch {
          // Sesija mikrofona se gasi i bez ove izmene.
        }
        busyRef.current = false;
      }
    };
  });

  useEffect(() => {
    if (state.isRecording) {
      recordingRef.current = true;
      return;
    }
    if (!recordingRef.current) return;
    recordingRef.current = false;
    void finishRef.current();
  }, [state.isRecording]);

  async function start() {
    setMessage(null);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setPhase('denied');
        return;
      }
      // Snimanje ide dalje i kad se ekran zaključa usred beleške.
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, allowsBackgroundRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record({ forDuration: limitSeconds });
      setPhase('recording');
    } catch {
      setPhase('error');
      setMessage(t('voice.recordFailed'));
    }
  }

  useEffect(() => {
    if (autoStart) void start();
    // Pokreće se samo jednom, kad se snimač otvori.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function stop() {
    try {
      if (recorder.getStatus().isRecording) {
        await recorder.stop();
        return;
      }
      if (!recordingRef.current) {
        setPhase('error');
        setMessage(t('voice.startFailed'));
      }
    } catch {
      setPhase('error');
      setMessage(t('voice.stopFailed'));
    }
  }

  const seconds = Math.min(limitSeconds, Math.max(0, Math.round(state.durationMillis / 1000)));

  if (stage) {
    return <VoiceStage phase={phase} seconds={seconds} limit={limitSeconds} message={message} onStart={() => void start()} onStop={() => void stop()} />;
  }

  if (phase === 'recording') {
    return (
      <View style={styles.live}>
        <View style={styles.dot} />
        <Text style={styles.time}>0:{String(seconds).padStart(2, '0')} / 0:30</Text>
        <Button label={t('voice.stop')} size="sm" onPress={() => void stop()}>
          <Feather name="square" size={size.iconSm} color={colors.onInk} />
        </Button>
      </View>
    );
  }

  if (phase === 'processing') {
    return (
      <View style={styles.live}>
        <ActivityIndicator color={colors.ink} />
        <Text style={styles.status}>{t('voice.processing')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Button label={label ?? t('voice.record')} size="sm" variant="secondary" onPress={() => void start()}>
        <Feather name="mic" size={size.iconSm} color={colors.ink} />
      </Button>
      {phase === 'denied' ? (
        <>
          <Text style={styles.error}>{t('voice.noMic')}</Text>
          <Button label={t('camera.openSettings')} size="sm" variant="ghost" onPress={() => void Linking.openSettings()} />
        </>
      ) : null}
      {phase === 'error' && message ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.tight * 2, alignItems: 'flex-start' },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    padding: space.gap,
    borderRadius: radius.control,
    backgroundColor: colors.skriptYellowSoft,
  },
  dot: { width: size.liveDot * 2, height: size.liveDot * 2, borderRadius: radius.pill, backgroundColor: colors.live },
  time: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink, fontVariant: ['tabular-nums'] },
  status: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
});
