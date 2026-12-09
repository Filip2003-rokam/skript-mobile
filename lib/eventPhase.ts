// Bez Supabase-a, da se može testirati i koristiti u čistim funkcijama.
export type EventPhase = 'before' | 'during' | 'after';

// Datum iz baze je kalendarski dan, ne ponoć u UTC.
export function localDay(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function eventPhase(startsOn: string | null, days: number | null, now = new Date()): { phase: EventPhase; day: number } {
  if (!startsOn || !days || days < 1) {
    return { phase: 'before', day: 1 };
  }
  const start = localDay(startsOn);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  if (today < start) return { phase: 'before', day: 1 };
  if (today >= end) return { phase: 'after', day: days };
  const day = Math.round((today.getTime() - start.getTime()) / 86400000) + 1;
  return { phase: 'during', day };
}

