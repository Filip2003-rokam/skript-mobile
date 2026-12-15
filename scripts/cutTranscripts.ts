// Sečenje snimka po sali na prozor jednog predavanja. Bez baze, da test može da ga pozove.

export type CutSegment = { speaker: string; start: number; end: number; text: string };

export type SavedSegment = { speaker: string; start: string; end: string; text: string };

export type TalkWindow = { startMs: number; endMs: number };

export type CutPart = {
  sala: string;
  recordingId: string;
  recordedStartedAt: string;
  recordedEndedAt: string | null;
  durationSec: number | null;
  segments: CutSegment[];
};

const speakerIndex = /^speaker_(\d+)$/i;

export function titleKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function talkWindow(startIso: string | null, endIso: string | null, fallbackStart: string, fallbackEnd: string): TalkWindow | null {
  const startMs = Date.parse(startIso || fallbackStart);
  const endMs = Date.parse(endIso || fallbackEnd);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return null;
  return { startMs, endMs };
}

function partEndMs(part: CutPart, startMs: number): number {
  const ended = part.recordedEndedAt ? Date.parse(part.recordedEndedAt) : Number.NaN;
  if (Number.isFinite(ended)) return ended;
  if (part.durationSec != null && Number.isFinite(part.durationSec)) return startMs + part.durationSec * 1000;
  return startMs;
}

function speakerName(label: string, names: string[], seen: Map<string, string>): string {
  const known = seen.get(label);
  if (known) return known;
  const index = speakerIndex.exec(label.trim());
  const at = index ? Number(index[1]) : seen.size;
  const name = at >= 0 && at < names.length ? names[at] : `Govornik ${at + 1}`;
  seen.set(label, name);
  return name;
}

// Segment ulazi ako mu je početak unutar prozora. Kraj prozora ne ulazi.
export function segmentsInWindow(parts: CutPart[], sala: string, window: TalkWindow, names: string[]): SavedSegment[] {
  const room = sala.trim().toLowerCase();
  const picked: { at: number; end: number; speaker: string; text: string; order: string }[] = [];
  for (const part of parts) {
    if (part.sala.trim().toLowerCase() !== room) continue;
    const origin = Date.parse(part.recordedStartedAt);
    if (!Number.isFinite(origin)) continue;
    const partEnd = partEndMs(part, origin);
    if (!(origin < window.endMs && partEnd > window.startMs)) continue;
    const seen = new Map<string, string>();
    for (const segment of part.segments) {
      const at = origin + segment.start * 1000;
      const end = origin + segment.end * 1000;
      if (at < window.startMs || at >= window.endMs) continue;
      const text = segment.text.trim();
      if (!text) continue;
      picked.push({ at, end, speaker: speakerName(segment.speaker, names, seen), text, order: part.recordingId });
    }
  }
  picked.sort((a, b) => a.at - b.at || a.order.localeCompare(b.order));
  const merged: SavedSegment[] = [];
  for (const row of picked) {
    const previous = merged[merged.length - 1];
    const start = new Date(row.at).toISOString();
    const end = new Date(row.end).toISOString();
    if (previous && previous.speaker === row.speaker && Date.parse(previous.end) >= row.at) {
      previous.end = end;
      previous.text = `${previous.text} ${row.text}`;
      continue;
    }
    merged.push({ speaker: row.speaker, start, end, text: row.text });
  }
  return merged;
}

export function transcriptText(segments: SavedSegment[]): string {
  return segments.map((segment) => `${segment.speaker}: ${segment.text}`).join('\n');
}

export function wordCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length;
}
