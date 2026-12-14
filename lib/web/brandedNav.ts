// Prepisano iz connectlog-5d7cd8eb/src/lib/brandedNav.ts @ f602c5eb5d4375cf51f6876bf287823943eb21b3
// Uvoz isFeatureEnabled je lokalni (lib/web/eventFeatures.ts), isti uslovi.

import { isFeatureEnabled, isOpenAccess, parseEventFeatures, type EventFeatures } from "./eventFeatures";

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

/** Ulaz za guestNavTabs iz reda eventa. Agenda prati qa ili ratings (kao na webu, bez brojanja sesija). Završeno prati summaries i ratings. */
export function eventNavInput(event: { features?: EventFeatures; access_mode?: string | null }): {
  openAccess: boolean;
  hasAgenda: boolean;
  features: EventFeatures;
  summariesOn: boolean;
  ratingsOn: boolean;
} {
  const features = parseEventFeatures(event.features);
  const access = event.access_mode ?? "networking";
  return {
    openAccess: isOpenAccess(event),
    hasAgenda: isFeatureEnabled(features, "qa", access) || isFeatureEnabled(features, "ratings", access),
    features,
    summariesOn: isFeatureEnabled(features, "summaries", access),
    ratingsOn: isFeatureEnabled(features, "ratings", access),
  };
}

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
