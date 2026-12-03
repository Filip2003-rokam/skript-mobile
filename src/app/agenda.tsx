import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCurrentEvent } from '../../lib/currentEvent';
import { eventAgendaHref } from '../../lib/eventRoutes';

// Stara adresa iz push obaveštenja i podsetnika: /agenda?view=myDay&slug=... vodi na Agendu tog eventa.
export default function OldAgendaLink() {
  const { slug: slugParam, view } = useLocalSearchParams<{ slug?: string; view?: string }>();
  const { slug: current, ready } = useCurrentEvent();
  const slug = slugParam || current;
  if (!slug && !ready) return null;
  if (!slug) return <Redirect href="/events" />;
  return <Redirect href={eventAgendaHref(slug, view === 'myDay' ? 'myDay' : 'agenda')} />;
}
