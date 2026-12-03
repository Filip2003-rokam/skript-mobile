import { useEffect } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { EventHome } from '../../../../../components/EventHome';
import { useCurrentEvent } from '../../../../../lib/currentEvent';

// Ekran jednog eventa. Otvoren event postaje trenutni, da mikrofon i nov kontakt znaju za koji je event.
export default function EventScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { slug: current, setSlug } = useCurrentEvent();

  useEffect(() => {
    if (slug && slug !== current) setSlug(slug).catch(() => undefined);
  }, [slug, current, setSlug]);

  return <EventHome slug={slug} />;
}
