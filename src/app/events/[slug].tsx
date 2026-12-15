import { Redirect, useLocalSearchParams } from 'expo-router';
import { eventHref } from '../../../lib/eventRoutes';

// Stara adresa eventa (/events/slug) vodi u event režim.
export default function OldEventLink() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  if (!slug) return <Redirect href="/" />;
  return <Redirect href={eventHref(slug)} />;
}
