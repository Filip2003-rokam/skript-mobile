import type { Href } from 'expo-router';

// Event je poseban režim: /e/[slug] zauzme ceo ekran i ima svoju donju traku.
export type EventPeopleView = 'suggestions' | 'requests' | 'connected';

// ask: pitanje koje ekran eventa odmah šalje Pitaj Skript.
export function eventHref(slug: string, ask?: string): Href {
  return { pathname: '/e/[slug]/index', params: ask ? { slug, ask } : { slug } };
}

export function eventAgendaHref(slug: string, view: 'agenda' | 'myDay' = 'agenda'): Href {
  return { pathname: '/e/[slug]/agenda', params: view === 'myDay' ? { slug, view } : { slug } };
}

// rematch: profil je upravo sačuvan, pa Ljudi odmah prave nove predloge.
export function eventPeopleHref(slug: string, view: EventPeopleView = 'suggestions', rematch = false): Href {
  return { pathname: '/e/[slug]/people', params: rematch ? { slug, view, rematch: '1' } : { slug, view } };
}
