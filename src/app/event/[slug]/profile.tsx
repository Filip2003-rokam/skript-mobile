import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { TextField } from '../../../../components/ui/TextField';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { needOptions, offerOptions, roleOptions, whyOptions } from '../../../../constants/options';
import { colors, size, space } from '../../../../constants/theme';
import { ChoiceChips, QuietLine, StepHeading, StepLabel, choiceLabels } from '../../../../components/ProfileChat';
import { getMyEventProfile, saveMyEventProfile } from '../../../../lib/services/attendeeService';
import { getEventBySlug } from '../../../../lib/services/eventService';
import { eventPeopleHref } from '../../../../lib/eventRoutes';
import { t } from '../../../../lib/i18n';

const steps = 4;

function toggle(list: string[], key: string) {
  return list.includes(key) ? list.filter((item) => item !== key) : [...list, key];
}

function saveMessage(error: unknown): string {
  const value = typeof error === 'object' && error !== null ? (error as { message?: string; code?: string }) : {};
  const text = `${value.code ?? ''} ${value.message ?? ''}`.toLowerCase();
  if (text.includes('23514') || text.includes('check constraint') || text.includes('violates check')) return t('eventProfile.choiceRejected');
  if (text.includes('42501') || text.includes('row-level') || text.includes('permission')) return t('eventProfile.saveDenied');
  if (text.includes('network') || text.includes('fetch') || text.includes('offline') || text.includes('timeout')) return t('errors.offline');
  return t('eventProfile.saveFailed');
}

export default function EventProfileScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const code = typeof slug === 'string' ? slug : '';
  const [eventId, setEventId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const seen = useRef<string | null>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [why, setWhy] = useState<string[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [company, setCompany] = useState('');
  const [offers, setOffers] = useState<string[]>([]);
  const [needs, setNeeds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    if (seen.current !== code) {
      seen.current = code;
      setEventId(null);
      setReady(false);
      setStep(0);
    }
    setMissing(false);
    setLoadFailed(false);
    setSaveError(null);
    getEventBySlug(code)
      .then(async (event) => {
        if (!active) return;
        if (!event) {
          setMissing(true);
          return;
        }
        setEventId(event.id);
        const profile = await getMyEventProfile(event.id);
        if (!active || !profile) return;
        setWhy(profile.why);
        setRole(profile.role);
        setCompany(profile.company ?? '');
        setOffers(profile.offers);
        setNeeds(profile.needs);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [code, attempt]);

  async function finish() {
    if (!eventId) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveMyEventProfile(eventId, { why, role, company: company.trim() || null, offers, needs });
      router.replace(eventPeopleHref(slug, 'suggestions', true));
    } catch (cause) {
      setSaveError(saveMessage(cause));
      setSaving(false);
    }
  }

  if (!ready && !eventId) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (missing || loadFailed || !eventId) {
    return (
      <Screen>
        <EmptyState
          icon={<Feather name={missing ? 'camera' : 'alert-circle'} size={size.iconMd} color={colors.ink} />}
          text={missing ? t('errors.eventMissingCode') : t('errors.profileLoad')}
          action={missing ? t('common.back') : t('common.retry')}
          onAction={() => (missing ? router.back() : setAttempt((value) => value + 1))}
        />
      </Screen>
    );
  }

  const previous = step === 1 ? choiceLabels(whyOptions, why) : step === 2 ? choiceLabels(roleOptions, role ? [role] : []) : step === 3 ? (company.trim() || t('eventProfile.skipped')) : '';
  const titles = [t('eventProfile.intro'), t('eventProfile.whatDoYouDo'), t('eventProfile.company'), t('eventProfile.offersNeeds')];

  return (
    <Screen scroll>
      <View style={styles.thread}>
        <StepHeading current={step + 1} total={steps} title={titles[step]} />
        {previous ? <QuietLine text={t('eventProfile.previous', { answer: previous })} /> : null}
        {step === 0 ? (
          <>
            <ChoiceChips options={whyOptions} selected={why} onPress={(key) => setWhy((list) => toggle(list, key))} />
            <Button label={t('common.continue')} disabled={why.length === 0} onPress={() => setStep(1)} />
          </>
        ) : null}
        {step === 1 ? (
          <ChoiceChips options={roleOptions} selected={role ? [role] : []} onPress={(key) => { setRole(key); setStep(2); }} />
        ) : null}
        {step === 2 ? (
          <>
            <TextField label={t('fields.company')} placeholder={t('eventProfile.companyPlaceholder')} value={company} onChangeText={setCompany} autoCapitalize="words" />
            <View style={styles.row}>
              <Button label={t('common.continue')} disabled={!company.trim()} onPress={() => setStep(3)} />
              <Button label={t('common.skip')} variant="secondary" onPress={() => { setCompany(''); setStep(3); }} />
            </View>
          </>
        ) : null}
        {step === 3 ? (
          <>
            <StepLabel text={t('eventProfile.offer')} />
            <ChoiceChips options={offerOptions} selected={offers} onPress={(key) => setOffers((list) => toggle(list, key))} />
            <StepLabel text={t('eventProfile.need')} />
            <ChoiceChips options={needOptions} selected={needs} onPress={(key) => setNeeds((list) => toggle(list, key))} />
            {saveError ? <InlineError text={saveError} /> : null}
            <Button label={t('common.done')} loading={saving} disabled={offers.length === 0 && needs.length === 0} onPress={() => void finish()} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  thread: { gap: space.gap },
  row: { flexDirection: 'row', gap: space.gap },
});
