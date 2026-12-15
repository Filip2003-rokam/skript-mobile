import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { colors, fontSize, fonts, space } from '../../constants/theme';
import { t } from '../../lib/i18n';
import { fetchSummaryState, requestSummary } from '../../lib/services/summaryService';
import { latestSavedSummary, limitReached } from '../../lib/web/summaryState';
import { ALL_TOPICS, SUMMARY_GOALS, SUMMARY_POLL_MS, SUMMARY_ROLES, type SummaryGoal, type SummaryRole, type SummaryState } from '../../lib/web/summaryTypes';

// Tri pitanja, jedno po jedno, pa sažetak. Dok se list pravi, provera na 30 s.
export function SummaryFlow({ sessionId, sessionTitle }: { sessionId: string; sessionTitle: string }) {
  const [state, setState] = useState<SummaryState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState<string | null>(null);
  const [role, setRole] = useState<SummaryRole | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setState(await fetchSummaryState(sessionId));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('summary.failed'));
    }
  }

  useEffect(() => {
    let active = true;
    fetchSummaryState(sessionId)
      .then((next) => {
        if (!active) return;
        setState(next);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : t('summary.failed'));
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!state?.available || state.sheet !== 'pending') return;
    let active = true;
    const timer = setInterval(() => {
      fetchSummaryState(sessionId)
        .then((next) => {
          if (!active) return;
          setState(next);
          setError(null);
        })
        .catch((cause: unknown) => {
          if (active) setError(cause instanceof Error ? cause.message : t('summary.failed'));
        });
    }, SUMMARY_POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [state, sessionId]);

  if (!state?.available) return error ? <Text style={styles.meta}>{error}</Text> : null;
  const saved = latestSavedSummary(state.saved);
  const full = limitReached(state.saved.length, state.limit);

  async function chooseGoal(goal: SummaryGoal) {
    if (!topic || !role) return;
    setBusy(true);
    setError(null);
    try {
      await requestSummary(sessionId, { topic, role, goal });
      setStep(0);
      setTopic(null);
      setRole(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('summary.failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{sessionTitle}</Text>
      {state.sheet === 'pending' ? <View style={styles.row}><ActivityIndicator color={colors.ink} /><Text style={styles.meta}>{t('summary.preparing')}</Text></View> : null}
      {state.sheet === 'failed' ? <Text style={styles.meta}>{t('summary.sheetFailed')}</Text> : null}
      {saved ? (
        <View style={styles.saved}>
          <Text style={styles.body}>{saved.content.summary}</Text>
          {saved.content.topic_covered === false ? <Text style={styles.meta}>{t('summary.uncovered')}</Text> : null}
          {saved.content.for_you.map((item) => <Text key={item} style={styles.point}>{item}</Text>)}
        </View>
      ) : null}
      {state.sheet === 'ready' && full ? <Text style={styles.meta}>{t('summary.limit')}</Text> : null}
      {state.sheet === 'ready' && !full ? (
        <View style={styles.steps}>
          <Text style={styles.question}>{step === 0 ? t('summary.topic') : step === 1 ? t('summary.role') : t('summary.goal')}</Text>
          <View style={styles.chips}>
            {step === 0 ? [{ id: ALL_TOPICS, name: t('summary.allTopics') }, ...state.topics].map((item) => (
              <Chip key={item.id} label={item.name} selected={topic === item.id} onPress={() => { setTopic(item.id); setStep(1); }} />
            )) : null}
            {step === 1 ? SUMMARY_ROLES.map((item) => (
              <Chip key={item} label={t(`summary.roles.${item}`)} selected={role === item} onPress={() => { setRole(item); setStep(2); }} />
            )) : null}
            {step === 2 ? SUMMARY_GOALS.map((item) => (
              <Chip key={item} label={t(`summary.goals.${item}`)} disabled={busy} onPress={() => void chooseGoal(item)} />
            )) : null}
          </View>
          {step > 0 ? <Button label={t('common.back')} variant="ghost" size="sm" onPress={() => setStep((value) => value - 1)} /> : null}
        </View>
      ) : null}
      {error ? <Text style={styles.meta}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.gap },
  title: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  question: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  point: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  saved: { gap: space.tight },
  steps: { gap: space.gap },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
});
