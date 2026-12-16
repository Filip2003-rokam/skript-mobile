import type { Href } from 'expo-router';

// Event je poseban režim: /e/[slug] zauzme ceo ekran i ima svoju donju traku.
export type EventPeopleView = 'suggestions' | 'requests' | 'connected';

// ask: pitanje koje ekran eventa odmah šalje Pitaj Skript.
export function eventHref(slug: string, ask?: string): Href {
  const path = `/e/${encodeURIComponent(slug)}`;
  return (ask ? { pathname: path, params: { ask } } : path) as Href;
}

export function eventAgendaHref(slug: string, view: 'agenda' | 'myDay' = 'agenda', sessionId?: string): Href {
  const params: { slug: string; view?: string; session?: string } = { slug };
  if (view === 'myDay') params.view = view;
  if (sessionId) params.session = sessionId;
  return { pathname: '/e/[slug]/agenda', params };
}

export function eventRecapHref(slug: string): Href {
  return { pathname: `/e/${encodeURIComponent(slug)}`, params: { recap: '1' } } as Href;
}

export function eventFinishedHref(slug: string): Href {
  return { pathname: '/e/[slug]/finished', params: { slug } };
}

// rematch: profil je upravo sačuvan, pa Ljudi odmah prave nove predloge.
export function eventPeopleHref(slug: string, view: EventPeopleView = 'suggestions', rematch = false): Href {
  return { pathname: '/e/[slug]/people', params: rematch ? { slug, view, rematch: '1' } : { slug, view } };
}
