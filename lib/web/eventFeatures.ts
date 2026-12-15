// Prepisano iz connectlog-5d7cd8eb/src/lib/eventFeatures.ts @ b12125b84c71414d5a74db2b24717f084333afee
// loadBrandedEvent.ts čita ista polja: features, access_mode, primary_color, description, end_date.

export type EventFeatureKey =
  | "matching"
  | "directory"
  | "qa"
  | "ratings"
  | "contacts"
  | "stats_public"
  /** Room recording + transcription (Faza 4). Off unless turned on. */
  | "summaries"
  /** Voice note on an accepted contact (Faza 7c). Off unless turned on. */
  | "voice_notes"
  /** Home questions about session notes (Faza 8). On only when summaries are on and this is not false. */
  | "event_chat"
  /** Applause measured by the room recorder. Off unless turned on, and only while recording (summaries) is on. */
  | "applause"
  /** Stands with a stamp card. Off unless turned on. */
  | "booths";

export type AccessMode = "networking" | "open";

export type EventFeatures = Record<string, unknown> | null | undefined;

const OPEN_FORCED_OFF: ReadonlySet<EventFeatureKey> = new Set([
  "matching",
  "directory",
  "contacts",
  "voice_notes",
]);

export function isOpenAccess(event: { access_mode?: string | null } | null | undefined): boolean {
  return event?.access_mode === "open";
}

export function parseEventFeatures(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as Record<string, unknown>;
}

/** Stored on branded_events.features. Not a boolean switch. */
export const TRANSCRIPTION_LANGUAGE_KEY = "transcription_language";

const LANGUAGE_CODE = /^[a-z]{2,3}$/;

export function transcriptionLanguageOf(features: EventFeatures): string | null {
  const raw = features && typeof features === "object" ? features[TRANSCRIPTION_LANGUAGE_KEY] : null;
  return typeof raw === "string" && LANGUAGE_CODE.test(raw) ? raw : null;
}

/** Drops the old prize text. It lived in features, which every guest can read. */
export function withoutBoothPrize(features: Record<string, unknown>): Record<string, unknown> {
  if (!Object.prototype.hasOwnProperty.call(features, "booth_prize")) return features;
  const next = { ...features };
  delete next.booth_prize;
  return next;
}

/** Stored on branded_events.features. Not a boolean switch. */
export const HOME_LAYOUT_KEY = "home_layout";

export type HomeLayout = "classic" | "chat";

/** Chat home only when the organizer chose it and notes chat is actually on. */
export function homeLayoutOf(features: EventFeatures): HomeLayout {
  const raw = features && typeof features === "object" ? features[HOME_LAYOUT_KEY] : null;
  if (raw === "chat" && eventChatEnabled(features)) return "chat";
  return "classic";
}

/** Keeps every other feature key. */
export function withHomeLayout(
  features: Record<string, unknown>,
  layout: HomeLayout,
): Record<string, unknown> {
  return { ...features, [HOME_LAYOUT_KEY]: layout };
}

/** Keeps every other feature key, including the boolean switches. */
export function withTranscriptionLanguage(
  features: Record<string, unknown>,
  code: string | null,
): Record<string, unknown> {
  const next = { ...features };
  if (code && LANGUAGE_CODE.test(code)) next[TRANSCRIPTION_LANGUAGE_KEY] = code;
  else delete next[TRANSCRIPTION_LANGUAGE_KEY];
  return next;
}

/** Empty object = all guest features on. `stats_public`, `summaries`, `voice_notes`, `applause` and `booths` default off.
 *  Open access forces matching, directory, contacts, and voice_notes off. */
export function isFeatureEnabled(
  features: EventFeatures,
  key: EventFeatureKey,
  accessMode?: string | null,
): boolean {
  if (accessMode === "open" && OPEN_FORCED_OFF.has(key)) return false;
  const f = features && typeof features === "object" ? features : {};
  if (key === "stats_public") return f.stats_public === true;
  if (key === "summaries") return f.summaries === true;
  if (key === "voice_notes") return f.voice_notes === true;
  if (key === "event_chat") return f.summaries === true && f.event_chat !== false;
  if (key === "applause") return f.summaries === true && f.applause === true;
  if (key === "booths") return f.booths === true;
  if (!(key in f)) return true;
  return f[key] !== false;
}

/** Guest AI matches. Off for open events, and whenever the organizer turns matching off. */
export function guestMatchingOn(features: EventFeatures, accessMode?: string | null): boolean {
  return accessMode !== "open" && isFeatureEnabled(features, "matching", accessMode);
}

/** Home content chat. On when notes are exactly on and the organizer has not turned it off. */
export function eventChatEnabled(features: EventFeatures): boolean {
  return isFeatureEnabled(features, "event_chat");
}

/** Joined attendees land on the event home about page. */
export function guestHomePath(slug: string, _features?: EventFeatures): string {
  return `/e/${slug}`;
}
