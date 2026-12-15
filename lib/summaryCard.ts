export type SummaryCard = { summary: string; points: string[] };

/** Sadržaj sažetka iz session_summaries: tekst i stavke „za tebe“. */
export function readSummaryCard(content: unknown): SummaryCard | null {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return null;
  const row = content as { summary?: unknown; for_you?: unknown };
  if (typeof row.summary !== 'string' || !row.summary.trim()) return null;
  const points = Array.isArray(row.for_you) ? row.for_you.filter((item): item is string => typeof item === 'string' && item.trim().length > 0) : [];
  return { summary: row.summary.trim(), points };
}
