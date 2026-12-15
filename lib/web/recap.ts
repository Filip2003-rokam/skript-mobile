import { eventPhase } from '../eventPhase';

// Isti oblik kao javni rekap na webu: tri poruke, primeri pitanja, brojevi i predavanja.
export type RecapStats = {
  sessions: number;
  speakers: number;
  speech_seconds: number;
  words: number;
};

export type RecapSession = {
  id: string;
  title: string;
  stage_name: string | null;
  starts_at: string | null;
  speakers: string[];
};

export type RecapContent = {
  messages: string[];
  examples: string[];
  stats: RecapStats;
  sessions: RecapSession[];
};

type SheetInput = {
  session_id: string;
  content: {
    title?: string;
    overview?: string;
    topics?: { name?: string; summary?: string }[];
  } | null;
};

type SessionInput = {
  id: string;
  title: string;
  room: string | null;
  speakers: string[];
  duration_min: number | null;
  start_time: string | null;
};

export function recapIsHome(event: { recap_published?: boolean | null; starts_on: string | null; days: number | null }, now = new Date()): boolean {
  return event.recap_published === true && eventPhase(event.starts_on, event.days, now).phase === 'after';
}

export function parseRecapContent(raw: unknown): RecapContent | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const row = raw as { messages?: unknown; examples?: unknown; stats?: unknown; sessions?: unknown };
  const messages = strings(row.messages, 6, 400);
  if (messages.length === 0) return null;
  const stats = row.stats && typeof row.stats === 'object' ? row.stats as Record<string, unknown> : {};
  const sessions = Array.isArray(row.sessions) ? row.sessions.flatMap(sessionFrom) : [];
  return {
    messages,
    examples: strings(row.examples, 4, 160),
    stats: {
      sessions: numberOf(stats.sessions),
      speakers: numberOf(stats.speakers),
      speech_seconds: numberOf(stats.speech_seconds),
      words: numberOf(stats.words),
    },
    sessions,
  };
}

// Rekap iz gotovih listova, bez modela: pregled predavanja postaje poruka.
export function buildRecapFromSheets(sessions: SessionInput[], sheets: SheetInput[]): RecapContent {
  const byId = new Map(sessions.map((session) => [session.id, session]));
  const ready = sheets.flatMap((sheet) => {
    const session = byId.get(sheet.session_id);
    const overview = clean(sheet.content?.overview, 320);
    if (!session || !overview) return [];
    return [{ session, overview, topics: sheet.content?.topics ?? [] }];
  });
  const speakers = new Set(ready.flatMap((item) => item.session.speakers ?? []));
  const words = ready.reduce((sum, item) => sum + item.overview.split(/\s+/).length, 0);
  const examples = ready
    .flatMap((item) => item.topics.map((topic) => clean(topic.name, 80)).filter(Boolean).map((name) => `Šta je rečeno o temi „${name}“?`))
    .slice(0, 4);
  return {
    messages: ready.map((item) => item.overview).slice(0, 3),
    examples: examples.length > 0 ? examples : ready.slice(0, 4).map((item) => `Šta je glavna poruka predavanja „${item.session.title}“?`),
    stats: {
      sessions: ready.length,
      speakers: speakers.size,
      speech_seconds: ready.reduce((sum, item) => sum + Math.max(0, item.session.duration_min ?? 0) * 60, 0),
      words,
    },
    sessions: ready.map((item) => ({
      id: item.session.id,
      title: item.session.title,
      stage_name: item.session.room,
      starts_at: item.session.start_time,
      speakers: item.session.speakers ?? [],
    })),
  };
}

function sessionFrom(value: unknown): RecapSession[] {
  if (!value || typeof value !== 'object') return [];
  const row = value as { id?: unknown; title?: unknown; stage_name?: unknown; starts_at?: unknown; speakers?: unknown };
  const id = clean(row.id, 80);
  const title = clean(row.title, 200);
  if (!id || !title) return [];
  return [{
    id,
    title,
    stage_name: clean(row.stage_name, 80) || null,
    starts_at: clean(row.starts_at, 40) || null,
    speakers: strings(row.speakers, 8, 80),
  }];
}

function strings(value: unknown, max: number, length: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => clean(item, length)).filter(Boolean).slice(0, max);
}

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function numberOf(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
}
