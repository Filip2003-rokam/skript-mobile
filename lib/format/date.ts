import { parseIsoDate } from '../contactDates';
import { countPhrase } from '../countPhrase';
import { localDay } from '../eventPhase';
import { appLanguage, t, type AppLanguage } from '../i18n';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const;
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

function asDate(value: string | Date): Date {
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate(), value.getHours(), value.getMinutes(), value.getSeconds(), value.getMilliseconds());
  return localDay(value);
}

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function calendarDiff(isoOrDate: Date, now: Date): number {
  return Math.round((startOfDay(isoOrDate).getTime() - startOfDay(now).getTime()) / 86400000);
}

function monthName(index: number, language: AppLanguage): string {
  return t(`dates.month.${MONTHS[index]}`, { lng: language });
}

function weekdayName(index: number, language: AppLanguage): string {
  return t(`dates.weekday.${WEEKDAYS[index]}`, { lng: language });
}

function dayForms(language: AppLanguage) {
  return {
    one: t('dates.dayOne', { lng: language }),
    few: t('dates.dayFew', { lng: language }),
    many: t('dates.dayMany', { lng: language }),
  };
}

function padClock(value: number): string {
  return String(value).padStart(2, '0');
}

/** „30. okt 2026“ / „30 Oct 2026“. */
export function dayLabel(value: string | Date, language = appLanguage()): string {
  const date = asDate(value);
  const month = monthName(date.getMonth(), language);
  if (language === 'en') return `${date.getDate()} ${month} ${date.getFullYear()}`;
  return `${date.getDate()}. ${month} ${date.getFullYear()}`;
}

/** Filter dana u agendi, kao na webu: „Fri · 30 Oct“ / „pet · 30. okt“. Bez datuma eventa: „Dan 2“. */
export function agendaDayLabel(startsOn: string | null, day: number, language = appLanguage()): string {
  if (!startsOn) return t('agenda.dayN', { day, lng: language });
  const date = localDay(startsOn);
  date.setDate(date.getDate() + Math.max(day, 1) - 1);
  const weekday = weekdayName(date.getDay(), language);
  const month = monthName(date.getMonth(), language);
  if (language === 'en') return `${weekday} · ${date.getDate()} ${month}`;
  return `${weekday} · ${date.getDate()}. ${month}`;
}

/** Isti mesec: „18–19. feb 2027“. Preko meseca: „30. okt – 2. nov 2026“. */
export function rangeLabel(startsOn: string | null, days: number | null, language = appLanguage()): string {
  if (!startsOn) return '';
  const start = localDay(startsOn);
  const span = days && days > 0 ? days : 1;
  if (span < 2) return dayLabel(start, language);
  const end = new Date(start);
  end.setDate(end.getDate() + span - 1);
  const startMonth = monthName(start.getMonth(), language);
  const endMonth = monthName(end.getMonth(), language);
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  if (sameMonth) {
    if (language === 'en') return `${start.getDate()}–${end.getDate()} ${startMonth} ${start.getFullYear()}`;
    return `${start.getDate()}–${end.getDate()}. ${startMonth} ${start.getFullYear()}`;
  }
  if (sameYear) {
    if (language === 'en') return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth} ${start.getFullYear()}`;
    return `${start.getDate()}. ${startMonth} – ${end.getDate()}. ${endMonth} ${start.getFullYear()}`;
  }
  return `${dayLabel(start, language)} – ${dayLabel(end, language)}`;
}

/** „Danas“, „Sutra“, „Kasni 7 dana“, „pon 21. dec“. */
export function relativeDue(iso: string, now = new Date(), language = appLanguage()): string {
  const date = parseIsoDate(iso) ?? localDay(iso);
  const diff = calendarDiff(date, now);
  if (diff === 0) return t('dates.today', { lng: language });
  if (diff === 1) return t('dates.tomorrow', { lng: language });
  if (diff < 0) {
    const phrase = countPhrase(-diff, dayForms(language), language);
    return t('dates.overdue', { lng: language, phrase });
  }
  const weekday = weekdayName(date.getDay(), language);
  const month = monthName(date.getMonth(), language);
  if (language === 'en') return `${weekday} ${date.getDate()} ${month}`;
  return `${weekday} ${date.getDate()}. ${month}`;
}

/** „sre 18. feb · 10:30“ / „Wed 18 Feb · 10:30“. */
export function timeLabel(at: Date, language = appLanguage()): string {
  const weekday = weekdayName(at.getDay(), language);
  const month = monthName(at.getMonth(), language);
  const clock = `${padClock(at.getHours())}:${padClock(at.getMinutes())}`;
  if (language === 'en') return `${weekday} ${at.getDate()} ${month} · ${clock}`;
  return `${weekday} ${at.getDate()}. ${month} · ${clock}`;
}

export function inDaysLabel(count: number, language = appLanguage()): string {
  return t('dates.inDays', { lng: language, phrase: countPhrase(count, dayForms(language), language) });
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'sent';

export function dueStatus(iso: string | null, done: boolean, now = new Date(), language = appLanguage()): { tone: DueTone; label: string } | null {
  if (done) return { tone: 'sent', label: t('followUp.sent', { lng: language }) };
  if (!iso) return null;
  const date = parseIsoDate(iso);
  if (!date) return null;
  const diff = calendarDiff(date, now);
  const label = relativeDue(iso, now, language);
  if (diff < 0) return { tone: 'overdue', label };
  if (diff === 0) return { tone: 'today', label };
  return { tone: 'soon', label };
}
