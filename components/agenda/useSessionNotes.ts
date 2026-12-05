import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { listMySessionNotes, type SessionNote } from '../../lib/services/sessionNoteService';

// Moje beleške po predavanju, da kartica i panel znaju gde je beleška već spremna.
// Osvežava se kad se ekran vrati u fokus, npr. posle snimanja.
export function useSessionNotes(eventId: string | null) {
  const [notes, setNotes] = useState<Map<string, SessionNote>>(new Map());

  useFocusEffect(
    useCallback(() => {
      if (!eventId) return undefined;
      let active = true;
      listMySessionNotes()
        .then((list) => {
          if (!active) return;
          const map = new Map<string, SessionNote>();
          // Lista ide od najnovije, pa prva beleška za predavanje ostaje.
          for (const note of list) if (note.eventId === eventId && !map.has(note.sessionId)) map.set(note.sessionId, note);
          setNotes(map);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [eventId]),
  );

  return notes;
}
