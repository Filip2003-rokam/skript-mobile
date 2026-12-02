import { useEffect, useState } from 'react';
import type { EventRow } from '../../lib/services/eventService';
import type { SessionRow } from '../../lib/services/sessionService';
import { setSessionSaved } from '../../lib/services/mySessionsService';
import { syncAgendaReminders } from '../../lib/services/agendaReminderService';
import { ratingReminders, sessionReminders } from '../../lib/reminders';
import { t } from '../../lib/i18n';

// Sačuvana predavanja na Agendi: čuvanje sa vraćanjem kad server odbije, i podsetnici za njih.
export function useSavedSessions(event: EventRow | null, sessions: SessionRow[], ready: boolean) {
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [saveError, setSaveError] = useState<string | null>(null);

  // Podsetnik 10 minuta pre svake sačuvane sesije i poziv na ocenu kad završi. Zakazuje ih telefon, pa stižu i bez mreže.
  useEffect(() => {
    if (!event || !ready) return;
    void syncAgendaReminders(event.id, 'session', sessionReminders({ slug: event.slug, startsOn: event.starts_on, sessions, savedIds }))
      .then(() => syncAgendaReminders(event.id, 'rating', ratingReminders({ startsOn: event.starts_on, sessions, savedIds })));
  }, [event, sessions, savedIds, ready]);

  function flip(id: string, on: boolean) {
    setSavedIds((current) => {
      const copy = new Set(current);
      if (on) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  }

  async function toggleSaved(session: SessionRow) {
    const next = !savedIds.has(session.id);
    setSaveError(null);
    flip(session.id, next);
    try {
      await setSessionSaved(session.id, next);
    } catch {
      setSaveError(t('session.saveFailed'));
      flip(session.id, !next);
    }
  }

  return { savedIds, setSavedIds, saveError, toggleSaved };
}
