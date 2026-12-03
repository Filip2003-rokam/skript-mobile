import { useCallback, useEffect, useState } from 'react';
import { useCurrentEvent } from '../../lib/currentEvent';
import { getEventBySlug, type EventRow } from '../../lib/services/eventService';
import { listSessions, sessionIsLive, type SessionRow } from '../../lib/services/sessionService';

const refreshMs = 5 * 60_000;

// Predavanja trenutnog eventa, učitana unapred, da mikrofon na traci odmah zna da li nešto traje.
// Šta je „uživo“ računa se u trenutku pritiska, po satu telefona. Agenda se osvežava na pet minuta.
export function useLiveSessions() {
  const { slug } = useCurrentEvent();
  const [data, setData] = useState<{ event: EventRow; sessions: SessionRow[] } | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const load = () => {
      getEventBySlug(slug)
        .then(async (event) => (event ? { event, sessions: await listSessions(event.id) } : null))
        .then((next) => {
          if (active) setData(next);
        })
        // Bez agende mikrofon samo otvara nov kontakt, kao ranije.
        .catch(() => undefined);
    };
    load();
    const timer = setInterval(load, refreshMs);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [slug]);

  return useCallback((): SessionRow[] => {
    if (!data || !slug || data.event.slug !== slug) return [];
    const now = new Date();
    return data.sessions.filter((session) => sessionIsLive(data.event.starts_on, data.event.days, session, now));
  }, [data, slug]);
}
