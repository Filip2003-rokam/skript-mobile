import { useCallback, useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { EventHome } from '../../../../components/EventHome';
import { RecapScreen } from '../../../../components/recap/RecapScreen';
import { LoadingState } from '../../../../components/ui/State';
import { getEventBySlug } from '../../../../lib/services/eventService';
import { recapIsHome } from '../../../../lib/web/recap';

export default function EventIndexScreen() {
  const { slug, ask, recap } = useLocalSearchParams<{ slug: string; ask?: string; recap?: string }>();
  const clearAsk = useCallback(() => router.setParams({ ask: undefined }), []);
  const forceRecap = recap === '1';
  const [mode, setMode] = useState<'loading' | 'home' | 'recap'>(forceRecap ? 'recap' : 'loading');

  useEffect(() => {
    if (forceRecap) {
      setMode('recap');
      return;
    }
    let active = true;
    getEventBySlug(slug)
      .then((row) => {
        if (active) setMode(row && recapIsHome(row) ? 'recap' : 'home');
      })
      .catch(() => {
        if (active) setMode('home');
      });
    return () => {
      active = false;
    };
  }, [slug, forceRecap]);

  if (mode === 'loading') return <LoadingState />;
  if (mode === 'recap') return <RecapScreen slug={slug} ask={ask} onAsked={clearAsk} />;
  return <EventHome slug={slug} ask={ask} onAsked={clearAsk} />;
}
