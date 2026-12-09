import { router, useLocalSearchParams } from 'expo-router';
import { People, type PeopleView } from '../../../../../components/People';

const views: PeopleView[] = ['suggestions', 'requests', 'connected'];

export default function EventPeopleScreen() {
  const { slug, view: viewParam, rematch } = useLocalSearchParams<{ slug: string; view?: string; rematch?: string }>();
  const view = views.includes(viewParam as PeopleView) ? (viewParam as PeopleView) : 'suggestions';
  return <People slug={slug} view={view} rematch={rematch === '1'} onView={(next) => router.setParams({ view: next })} />;
}
