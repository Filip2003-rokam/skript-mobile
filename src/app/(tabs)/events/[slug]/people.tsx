import { router, useLocalSearchParams } from 'expo-router';
import { People, type PeopleView } from '../../../../../components/People';

const views: PeopleView[] = ['suggestions', 'requests', 'connected'];

export default function EventPeopleScreen() {
  const { slug, view: viewParam } = useLocalSearchParams<{ slug: string; view?: string }>();
  const view = views.includes(viewParam as PeopleView) ? (viewParam as PeopleView) : 'suggestions';
  return <People slug={slug} view={view} onView={(next) => router.setParams({ view: next })} />;
}
