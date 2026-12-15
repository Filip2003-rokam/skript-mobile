import { eventPhase, type EventPhase } from './eventPhase';

type Dated = { starts_on: string | null; days: number | null; name: string };

function dayNumber(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

/** Koliko kalendarskih dana do početka eventa (0 = danas). */
export function daysUntil(startsOn: string, now = new Date()): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  return Math.round(dayNumber(startsOn) - today);
}

// Eventi na ekranu Eventi: prvo onaj koji traje, pa predstojeći od najbližeg, pa prošli od najnovijeg.
export function groupEvents<T extends Dated>(events: T[], now = new Date()): { phase: EventPhase; events: T[] }[] {
  const groups: Record<EventPhase, T[]> = { during: [], before: [], after: [] };
  for (const event of events) groups[eventPhase(event.starts_on, event.days, now).phase].push(event);
  const start = (event: T) => (event.starts_on ? dayNumber(event.starts_on) : Number.MAX_SAFE_INTEGER);
  groups.before.sort((a, b) => start(a) - start(b) || a.name.localeCompare(b.name));
  groups.after.sort((a, b) => start(b) - start(a) || a.name.localeCompare(b.name));
  groups.during.sort((a, b) => start(a) - start(b));
  return (['during', 'before', 'after'] as const).filter((phase) => groups[phase].length > 0).map((phase) => ({ phase, events: groups[phase] }));
}

/** Moj Skript: event koji traje je prvi. Ostali idu od najnovijeg. */
export function archiveOrder<T extends Dated>(events: T[], now = new Date()): T[] {
  const start = (event: T) => (event.starts_on ? dayNumber(event.starts_on) : 0);
  return [...events].sort((a, b) => {
    const liveA = eventPhase(a.starts_on, a.days, now).phase === 'during' ? 0 : 1;
    const liveB = eventPhase(b.starts_on, b.days, now).phase === 'during' ? 0 : 1;
    if (liveA !== liveB) return liveA - liveB;
    return start(b) - start(a) || a.name.localeCompare(b.name);
  });
}
