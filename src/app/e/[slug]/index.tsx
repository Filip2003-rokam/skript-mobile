import { useCallback, useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { EventHome } from '../../../../components/EventHome';
import { RecapScreen } from '../../../../components/recap/RecapScreen';
import { LoadingState } from '../../../../components/ui/State';
import { getEventBySlug } from '../../../../lib/services/eventService';
import { recapIsHome } from '../../../../lib/web/recap';

export default function EventIndexScreen() {
  const { slug, ask } = useLocalSearchParams<{ slug: string; ask?: string }>();
  const clearAsk = useCallback(() => router.setParams({ ask: undefined }), []);
  const [mode, setMode] = useState<'loading' | 'home' | 'recap'>('loading');

  useEffect(() => {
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
  }, [slug]);

  if (mode === 'loading') return <LoadingState />;
  if (mode === 'recap') return <RecapScreen slug={slug} ask={ask} onAsked={clearAsk} />;
  return <EventHome slug={slug} ask={ask} onAsked={clearAsk} />;
}
