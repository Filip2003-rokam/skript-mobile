import type { Href } from 'expo-router';

// Adrese unutar taba Eventi. Event ima svoj ekran, a Agenda i Ljudi na eventu su ispod njega,
// pa traka na dnu ostaje i kad si u eventu.
export type EventPeopleView = 'suggestions' | 'requests' | 'connected';

// ask: pitanje koje ekran eventa odmah šalje Pitaj Skript.
export function eventHref(slug: string, ask?: string): Href {
  return { pathname: '/events/[slug]', params: ask ? { slug, ask } : { slug } };
}

export function eventAgendaHref(slug: string, view: 'agenda' | 'myDay' = 'agenda'): Href {
  return { pathname: '/events/[slug]/agenda', params: view === 'myDay' ? { slug, view } : { slug } };
}

// rematch: profil je upravo sačuvan, pa Ljudi odmah prave nove predloge.
export function eventPeopleHref(slug: string, view: EventPeopleView = 'suggestions', rematch = false): Href {
  return { pathname: '/events/[slug]/people', params: rematch ? { slug, view, rematch: '1' } : { slug, view } };
}
