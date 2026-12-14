import type { SessionCardExtras } from '../ui/SessionCard';
import type { SessionRow } from '../../lib/services/sessionService';

type Input = {
  savedIds: Set<string>;
  toggleSaved: (session: SessionRow) => Promise<void> | void;
  show: (session: SessionRow) => void;
};

// Sačuvaj jednim dodirom. Beleške se otvaraju u panelu predavanja, bez snimanja sa telefona.
export function cardExtras({ savedIds, toggleSaved, show }: Input) {
  return (session: SessionRow): SessionCardExtras => ({
    saved: savedIds.has(session.id),
    onToggleSave: () => void toggleSaved(session),
    noteReady: true,
    onNote: () => show(session),
  });
}
