// Dan predavanja u odnosu na početak eventa, po kalendaru Beograda.

const zone = 'Europe/Belgrade';

export type DatedTalk = { starts_at: string; ends_at: string };

export function belgrade(iso: string, kind: 'date' | 'time'): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return kind === 'date' ? `${get('year')}-${get('month')}-${get('day')}` : `${get('hour')}:${get('minute')}`;
}

export function dayNumber(startsOn: string, iso: string): number {
  const start = Date.parse(`${startsOn}T00:00:00Z`);
  const talk = Date.parse(`${belgrade(iso, 'date')}T00:00:00Z`);
  return Math.floor((talk - start) / 86400000) + 1;
}

export function alignDates(talks: { starts_at: string }[]): { startsOn: string; days: number } | null {
  const dates = [...new Set(talks.filter((talk) => talk.starts_at).map((talk) => belgrade(talk.starts_at, 'date')))].sort();
  if (dates.length === 0) return null;
  return { startsOn: dates[0], days: dates.length };
}

export function sessionSchedule(talk: DatedTalk): { start_time: string; duration_min: number } {
  const minutes = Math.round((Date.parse(talk.ends_at) - Date.parse(talk.starts_at)) / 60000);
  return {
    start_time: belgrade(talk.starts_at, 'time'),
    duration_min: Number.isFinite(minutes) ? Math.max(1, minutes) : 1,
  };
}
