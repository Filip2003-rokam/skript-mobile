// Prepisano iz connectlog-5d7cd8eb/src/lib/eventFeatures.ts @ f602c5eb5d4375cf51f6876bf287823943eb21b3
// (isti commit menja i brandedNav.ts). Samo deo koji guestNavTabs zove. Faza 2 dopunjuje pravo polje.

export type EventFeatureKey =
  | "matching"
  | "agenda"
  | "contacts"
  | "voice_notes"
  | "summaries"
  | "qa"
  | "ratings"
  | "stats_public"
  | "event_chat"
  | "applause"
  | "booths"
  | "directory";

export type EventFeatures = Partial<Record<EventFeatureKey, boolean>> | null;

const OPEN_FORCED_OFF = new Set<EventFeatureKey>(["matching", "directory", "contacts", "voice_notes"]);

export function isFeatureEnabled(
  features: EventFeatures,
  key: EventFeatureKey,
  opts?: { accessMode?: string | null },
): boolean {
  if (opts?.accessMode === "open" && OPEN_FORCED_OFF.has(key)) return false;
  if (key === "stats_public" || key === "summaries") return features?.[key] === true;
  if (key === "voice_notes") return features?.voice_notes === true;
  if (key === "event_chat" || key === "applause" || key === "booths") return features?.[key] === true;
  if (!features || !(key in features)) return true;
  return features[key] !== false;
}
