import { useCallback, useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { EventHome } from '../../../../../components/EventHome';
import { useCurrentEvent } from '../../../../../lib/currentEvent';

// Ekran jednog eventa. Otvoren event postaje trenutni, da mikrofon i nov kontakt znaju za koji je event.
export default function EventScreen() {
  const { slug, ask } = useLocalSearchParams<{ slug: string; ask?: string }>();
  const { slug: current, setSlug } = useCurrentEvent();

  useEffect(() => {
    if (slug && slug !== current) setSlug(slug).catch(() => undefined);
  }, [slug, current, setSlug]);

  // Pitanje iz parametra se šalje jednom, pa se briše iz adrese da se ne pošalje opet.
  const clearAsk = useCallback(() => router.setParams({ ask: undefined }), []);

  return <EventHome slug={slug} ask={ask} onAsked={clearAsk} />;
}
