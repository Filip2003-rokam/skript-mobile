// Kopija lib/web/summaryTypes.ts. Deno traži .ts u importu, a aplikacija ne dozvoljava taj sufiks.
// Oblici kao u connectlog guestSummary.ts: stanje za dugme i sadržaj sažetka.

export type SummaryRole = 'founder' | 'investor' | 'student' | 'company' | 'other';
export type SummaryGoal = 'steps' | 'ideas' | 'quotes';
export type SummaryLocale = 'sr' | 'en';
export const SUMMARY_ROLES: SummaryRole[] = ['founder', 'investor', 'student', 'company', 'other'];
export const SUMMARY_GOALS: SummaryGoal[] = ['steps', 'ideas', 'quotes'];
export const ALL_TOPICS = 'all';

export type SummaryChoice = { topic: string; role: SummaryRole; goal: SummaryGoal; locale: SummaryLocale };
export type SummaryContent = { summary: string; for_you: string[]; topic_covered: boolean };
export type SavedSummary = SummaryChoice & { content: SummaryContent; created_at: string };

export type SummaryState =
  | { available: false }
  | {
      available: true;
      sheet: 'pending' | 'ready' | 'failed';
      topics: { id: string; name: string }[];
      saved: SavedSummary[];
      limit: number;
    };

export const SUMMARY_POLL_MS = 30_000;
export const SUMMARY_LIMITS = { perSession: 3, perDay: 20, sheetAttempts: 3 };
export const SHEET_STALE_MS = 10 * 60 * 1000;
