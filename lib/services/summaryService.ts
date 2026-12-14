import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { appLanguage, t } from '../i18n';
import { getSession } from './authService';
import { summaryLocale } from '../web/summaryState';
import type { SummaryChoice, SummaryContent, SummaryState } from '../web/summaryTypes';

export async function fetchSummaryState(sessionId: string): Promise<SummaryState> {
  const data = await call({ action: 'state', session_id: sessionId });
  if (!data || data.available === false) return { available: false };
  return data as SummaryState;
}

export async function requestSummary(sessionId: string, choice: Omit<SummaryChoice, 'locale'>): Promise<{ content: SummaryContent; fromSaved: boolean }> {
  const data = await call({ action: 'generate', session_id: sessionId, ...choice, locale: summaryLocale(appLanguage()) });
  const row = data as { summary?: SummaryContent; saved?: boolean; error?: string } | null;
  if (!row?.summary) throw new Error(messageFor(row?.error));
  return { content: row.summary, fromSaved: Boolean(row.saved) };
}

async function call(body: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const session = await getSession();
  if (!session) throw new Error(t('errors.signedOutRetry'));
  const { data, error } = await supabase.functions.invoke('session-summary', { body });
  if (error) throw new Error(await functionMessage(error));
  return data as Record<string, unknown> | null;
}

function messageFor(code: string | undefined): string {
  if (code === 'summary_limit' || code === 'rate_limited') return t('summary.limit');
  if (code === 'sheet_not_ready') return t('summary.preparing');
  return t('summary.failed');
}

async function functionMessage(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError && error.context instanceof Response) {
    try {
      const body = (await error.context.json()) as { error?: unknown };
      if (typeof body.error === 'string') return messageFor(body.error);
    } catch {
      return t('summary.failed');
    }
  }
  return t('summary.failed');
}
