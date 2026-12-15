import { router, useLocalSearchParams } from 'expo-router';
import { Agenda } from '../../../../components/Agenda';

export default function EventAgendaScreen() {
  const { slug, view: viewParam, session } = useLocalSearchParams<{ slug: string; view?: string; session?: string }>();
  const view = viewParam === 'myDay' ? 'myDay' : 'agenda';
  const openSessionId = Array.isArray(session) ? session[0] : session;
  return <Agenda slug={slug} view={view} openSessionId={openSessionId} onView={(next) => router.setParams({ view: next })} />;
}
