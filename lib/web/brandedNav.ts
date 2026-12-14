// Prepisano iz connectlog-5d7cd8eb/src/lib/brandedNav.ts @ f602c5eb5d4375cf51f6876bf287823943eb21b3
// Uvoz isFeatureEnabled je lokalni (lib/web/eventFeatures.ts), isti uslovi.

import { isFeatureEnabled, type EventFeatures } from "./eventFeatures";

export type GuestNavKey = "home" | "recap" | "agenda" | "finished" | "people" | "contacts";

export function guestNavTabs(opts: {
  openAccess: boolean;
  hasAgenda: boolean;
  features: EventFeatures;
  summariesOn: boolean;
  ratingsOn: boolean;
  /** Post-event home: Rekap zamenjuje Početnu. */
  recapHome?: boolean;
  /** Posetilac rekap početne vidi samo Rekap i Agendu. */
  recapVisitor?: boolean;
}): GuestNavKey[] {
  const tabs: GuestNavKey[] = [opts.recapHome ? "recap" : "home"];
  if (opts.openAccess || opts.hasAgenda) tabs.push("agenda");
  if (opts.recapHome && opts.recapVisitor && !opts.openAccess) return tabs;
  if (opts.summariesOn || opts.ratingsOn) tabs.push("finished");
  if (!opts.openAccess && isFeatureEnabled(opts.features, "directory")) tabs.push("people");
  if (!opts.openAccess && isFeatureEnabled(opts.features, "contacts")) tabs.push("contacts");
  return tabs;
}

/** Dok faza 2 ne donese pravo polje features, traka eventa je puna. */
export const phase1Nav = {
  openAccess: false,
  hasAgenda: true,
  features: {
    matching: true,
    directory: true,
    contacts: true,
    summaries: true,
    ratings: true,
    voice_notes: true,
  },
  summariesOn: true,
  ratingsOn: true,
};

/** Aktivan tab gostujuće trake za putanju. Početna samo na /e/:slug. */
export function guestTabActive(pathname: string, slug: string, key: GuestNavKey): boolean {
  const root = `/e/${slug}`;
  if (key === "home") return pathname === root || pathname === `${root}/`;
  if (key === "recap") return pathname === root || pathname === `${root}/` || pathname.startsWith(`${root}/recap`);
  if (key === "people") return pathname.startsWith(`${root}/who`) || pathname.startsWith(`${root}/matches`) || pathname.startsWith(`${root}/compass`);
  if (key === "agenda") {
    return pathname.startsWith(`${root}/agenda`) || pathname.startsWith(`${root}/my-agenda`) || pathname.startsWith(`${root}/s/`) || pathname.startsWith(`${root}/live/`);
  }
  if (key === "finished") return pathname.startsWith(`${root}/summaries`);
  return pathname.startsWith(`${root}/contacts`);
}

/** Putanja koju guestTabActive razume, za ime ekrana u Expo ruteru. */
export function guestPathForRoute(slug: string, route: string): string {
  const root = `/e/${slug}`;
  if (route === "index") return root;
  if (route === "finished") return `${root}/summaries`;
  if (route === "people") return `${root}/who`;
  return `${root}/${route}`;
}
