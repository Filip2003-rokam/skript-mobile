import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { getSession } from './authService';
import { appLanguage, t } from '../i18n';

import { toAnswer, type AskTurn } from '../askAnswer';

export type { AskAction, AskTurn } from '../askAnswer';

// Šalje poslednjih deset poruka funkciji ask-event. Razgovor se nigde ne čuva.
export async function askSkript(slug: string, turns: AskTurn[]): Promise<AskTurn> {
  const session = await getSession();
  if (!session) throw new Error(t('errors.signedOutRetry'));
  const { data, error } = await supabase.functions.invoke('ask-event', {
    body: { slug, lang: appLanguage(), turns: turns.slice(-10).map(({ role, text }) => ({ role, text })) },
  });
  if (error) throw new Error(await functionMessage(error));
  const answer = toAnswer(data);
  if (!answer) throw new Error(t('ask.failed'));
  return answer;
}

async function functionMessage(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError && error.context instanceof Response) {
    try {
      const body = (await error.context.json()) as { error?: unknown };
      if (typeof body.error === 'string' && body.error.trim()) return body.error;
    } catch {
      return t('ask.failed');
    }
  }
  return t('ask.failed');
}
