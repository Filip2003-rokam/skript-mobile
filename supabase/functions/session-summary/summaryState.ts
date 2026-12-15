import { eventPhase } from '../../../lib/eventPhase.ts';
import {
  ALL_TOPICS,
  SUMMARY_GOALS,
  SHEET_STALE_MS,
  SUMMARY_LIMITS,
  SUMMARY_ROLES,
  type SavedSummary,
  type SummaryChoice,
  type SummaryContent,
  type SummaryLocale,
} from './summaryTypes.ts';

export function summaryLocale(language: string | undefined): SummaryLocale {
  return (language ?? '').toLowerCase().startsWith('sr') ? 'sr' : 'en';
}

export function sameChoice(a: SummaryChoice, b: SummaryChoice): boolean {
  return a.topic === b.topic && a.role === b.role && a.goal === b.goal && a.locale === b.locale;
}

export function isSummaryChoice(value: { topic?: unknown; role?: unknown; goal?: unknown; locale?: unknown }): value is SummaryChoice {
  return typeof value.topic === 'string'
    && value.topic.length > 0
    && (SUMMARY_ROLES as string[]).includes(String(value.role))
    && (SUMMARY_GOALS as string[]).includes(String(value.goal))
    && (value.locale === 'sr' || value.locale === 'en');
}

export function latestSavedSummary(saved: SavedSummary[]): SavedSummary | null {
  if (saved.length === 0) return null;
  return saved.reduce((best, item) => {
    const bestMs = Date.parse(best.created_at);
    const itemMs = Date.parse(item.created_at);
    if (Number.isNaN(itemMs)) return best;
    if (Number.isNaN(bestMs) || itemMs >= bestMs) return item;
    return best;
  });
}

export function limitReached(savedCount: number, limit = SUMMARY_LIMITS.perSession): boolean {
  return savedCount >= limit;
}

export function topicUncovered(content: SummaryContent | null | undefined): boolean {
  return content?.topic_covered === false;
}

export type SheetPhase = 'hidden' | 'pending' | 'ready' | 'failed';

export type SheetClock = {
  hasTranscript: boolean;
  status: 'processing' | 'done' | 'failed' | null;
  attempts: number;
  requestedAt?: string | null;
  now?: number;
};

export function sheetProcessingStale(requestedAt: string | null | undefined, now: number): boolean {
  const at = requestedAt ? Date.parse(requestedAt) : Number.NaN;
  if (!Number.isFinite(at)) return true;
  return now - at > SHEET_STALE_MS;
}

export function sheetPhase(input: SheetClock): SheetPhase {
  if (input.status === 'done') return 'ready';
  if (!input.hasTranscript) return 'hidden';
  if (input.status === 'failed' && input.attempts >= SUMMARY_LIMITS.sheetAttempts) return 'failed';
  return 'pending';
}

export function canRebuildSheet(input: SheetClock): boolean {
  if (!input.hasTranscript || input.status === 'done') return false;
  if (input.status === 'failed' && input.attempts >= SUMMARY_LIMITS.sheetAttempts) return false;
  if (input.status === 'processing') return sheetProcessingStale(input.requestedAt, input.now ?? Date.now());
  return true;
}

export function sessionHasEnded(
  startsOn: string | null,
  days: number | null,
  session: { day: number | null; start_time: string | null; duration_min: number | null },
  now = new Date(),
): boolean {
  const timing = eventPhase(startsOn, days, now);
  if (timing.phase === 'before') return false;
  if (timing.phase === 'after' || (session.day ?? 1) < timing.day) return true;
  if ((session.day ?? 1) > timing.day || !session.start_time) return false;
  const minute = now.getHours() * 60 + now.getMinutes();
  const [hour, min] = session.start_time.split(':').map(Number);
  return minute >= hour * 60 + min + (session.duration_min ?? 0);
}

export function topicAllowed(topic: string, topics: { id: string }[]): boolean {
  return topic === ALL_TOPICS || topics.some((item) => item.id === topic);
}
