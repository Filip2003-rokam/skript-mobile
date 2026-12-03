import { router, useLocalSearchParams } from 'expo-router';
import { Agenda } from '../../../../../components/Agenda';

export default function EventAgendaScreen() {
  const { slug, view: viewParam } = useLocalSearchParams<{ slug: string; view?: string }>();
  const view = viewParam === 'myDay' ? 'myDay' : 'agenda';
  return <Agenda slug={slug} view={view} onView={(next) => router.setParams({ view: next })} />;
}
