import { useRef, useState } from 'react';
import { askSkript, type AskTurn } from '../../lib/services/askService';
import { t } from '../../lib/i18n';

// Razgovor sa Pitaj Skript za jedan event. Živi dok je ekran otvoren i ne čuva se nigde.
export function useAskThread(slug: string) {
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busyRef.current || !slug) return;
    busyRef.current = true;
    const next: AskTurn[] = [...turns, { role: 'user', text: question }];
    setTurns(next);
    setError(null);
    setBusy(true);
    try {
      const answer = await askSkript(slug, next);
      setTurns((current) => [...current, answer]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('ask.failed'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function reset() {
    if (busyRef.current) return;
    setTurns([]);
    setError(null);
  }

  return { turns, busy, error, send, reset };
}

export type AskThread = ReturnType<typeof useAskThread>;
