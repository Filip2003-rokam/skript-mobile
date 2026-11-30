import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { FollowUpDraftActions } from '../voice/FollowUpDraftActions';
import { colors, fontSize, fonts, size, space, trackingWide } from '../../constants/theme';
import { draftFollowUp, splitDraft, type FollowUpTone } from '../../lib/services/voiceNoteService';
import { t } from '../../lib/i18n';

type FollowUpCardProps = {
  note: string | null;
  draft: string | null;
  name: string;
  company: string | null;
  eventName: string | null;
  email: string | null;
  done: boolean;
  onDraft: (draft: string | null) => Promise<void>;
  onDone: (done: boolean) => Promise<void>;
};

// Mejl posle razgovora: nacrt iz beleške, ton, kopiranje ili mejl aplikacija. Ništa se ne šalje samo.
export function FollowUpCard({ note, draft, name, company, eventName, email, done, onDraft, onDone }: FollowUpCardProps) {
  const [subject, setSubject] = useState(splitDraft(draft).subject);
  const [body, setBody] = useState(splitDraft(draft).body);
  const [tone, setTone] = useState<FollowUpTone>('plain');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const source = note?.trim() ?? '';
  const hasDraft = Boolean(subject || body);

  useEffect(() => {
    const next = splitDraft(draft);
    setSubject(next.subject);
    setBody(next.body);
  }, [draft]);

  async function write(next: FollowUpTone) {
    if (!source) return;
    setBusy(true);
    setError(null);
    try {
      const result = await draftFollowUp({ note: source, name, company, event: eventName, tone: next });
      setTone(next);
      setSubject(result.subject);
      setBody(result.body);
      await onDraft(result.followUpDraft);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('followUp.draftFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card variant="surface" style={styles.card}>
      <Text style={styles.kicker}>{t('followUp.title')}</Text>
      {hasDraft ? (
        <>
          <Text style={styles.meta}>
            {t('followUp.to')} <Text style={styles.strong}>{name}</Text>
          </Text>
          {subject ? (
            <Text style={styles.subject}>
              <Text style={styles.meta}>{t('followUp.subject')} </Text>
              {subject}
            </Text>
          ) : null}
          {body ? <Text selectable style={styles.body}>{body}</Text> : null}
          <View style={styles.row}>
            <Chip label={t('followUp.shorter')} selected={tone === 'shorter'} disabled={busy || !source} onPress={() => void write(tone === 'shorter' ? 'plain' : 'shorter')} />
            <Chip label={t('followUp.formal')} selected={tone === 'formal'} disabled={busy || !source} onPress={() => void write(tone === 'formal' ? 'plain' : 'formal')} />
          </View>
          <FollowUpDraftActions email={email} subject={subject} body={body} copyLabel={t('common.copy')} />
        </>
      ) : (
        <>
          <Text style={styles.empty}>{source ? t('followUp.emptyHint') : t('followUp.noNoteHint')}</Text>
          <Button label={t('followUp.makeDraft')} size="sm" variant="secondary" loading={busy} disabled={!source} onPress={() => void write('plain')} style={styles.start}>
            <Feather name="feather" size={size.iconSm} color={colors.ink} />
          </Button>
        </>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.divider} />
      {done ? (
        <View style={styles.sentRow}>
          <Feather name="check-circle" size={size.iconMd} color={colors.ok} />
          <Text style={styles.sent}>{t('followUp.sent')}</Text>
          <Button label={t('followUp.undo')} size="sm" variant="ghost" onPress={() => void onDone(false)} />
        </View>
      ) : (
        <Button label={t('followUp.markSent')} size="sm" variant="ghost" onPress={() => void onDone(true)} style={styles.start}>
          <Feather name="check" size={size.iconSm} color={colors.ink} />
        </Button>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.gap },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  strong: { fontFamily: fonts.semibold, color: colors.ink },
  subject: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
  empty: { fontFamily: fonts.regular, fontSize: fontSize.fs13, lineHeight: fontSize.fs22 - size.ring, color: colors.text2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
  start: { alignSelf: 'flex-start' },
  divider: { height: size.border, backgroundColor: colors.hairline },
  sentRow: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  sent: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
});
