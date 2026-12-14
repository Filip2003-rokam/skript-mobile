import { useCallback } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { EventHome } from '../../../../components/EventHome';

export default function EventIndexScreen() {
  const { slug, ask } = useLocalSearchParams<{ slug: string; ask?: string }>();
  const clearAsk = useCallback(() => router.setParams({ ask: undefined }), []);
  return <EventHome slug={slug} ask={ask} onAsked={clearAsk} />;
}
