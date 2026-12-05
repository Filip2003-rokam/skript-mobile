import { router } from 'expo-router';
import type { SessionCardExtras } from '../ui/SessionCard';
import type { SessionNote } from '../../lib/services/sessionNoteService';
import type { SessionRow } from '../../lib/services/sessionService';

type Input = {
  savedIds: Set<string>;
  toggleSaved: (session: SessionRow) => Promise<void> | void;
  notes: Map<string, SessionNote>;
  show: (session: SessionRow) => void;
};

// Na kartici: sačuvaj jednim dodirom i žuto dugme za belešku dok predavanje traje ili posle njega.
// Ako beleška već postoji, otvara se panel sa njom; ako ne, odmah snimanje.
export function cardExtras({ savedIds, toggleSaved, notes, show }: Input) {
  return (session: SessionRow): SessionCardExtras => ({
    saved: savedIds.has(session.id),
    onToggleSave: () => void toggleSaved(session),
    noteReady: notes.has(session.id),
    onNote: () => (notes.has(session.id) ? show(session) : router.push({ pathname: '/session/[id]/note', params: { id: session.id } })),
  });
}
