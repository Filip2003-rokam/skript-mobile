import { supabase } from '../supabase';
import { t } from '../i18n';

export type AudienceQuestion = {
  id: string;
  session_id: string;
  body: string;
  display_name: string | null;
  status: string;
  vote_count: number;
  created_at: string;
  mine: boolean;
};

const columns = 'id, session_id, body, display_name, status, vote_count, created_at';

export function questionsByVotes<T extends { vote_count: number; created_at: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.vote_count - a.vote_count || Date.parse(a.created_at) - Date.parse(b.created_at));
}

export async function listSessionQuestions(sessionId: string): Promise<AudienceQuestion[]> {
  const { data, error } = await supabase.from('session_questions').select(columns).eq('session_id', sessionId);
  if (error) throw error;
  return withMine((data ?? []) as Omit<AudienceQuestion, 'mine'>[]);
}

export async function listEventQuestions(sessionIds: string[]): Promise<AudienceQuestion[]> {
  if (sessionIds.length === 0) return [];
  const { data, error } = await supabase.from('session_questions').select(columns).in('session_id', sessionIds);
  if (error) throw error;
  return withMine((data ?? []) as Omit<AudienceQuestion, 'mine'>[]);
}

export async function askSessionQuestion(sessionId: string, body: string): Promise<void> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error(t('errors.signedOutRetry'));
  const { error } = await supabase.from('session_questions').insert({ session_id: sessionId, user_id: userData.user.id, body: body.trim() });
  if (error) throw new Error(questionMessage(error.message));
}

export async function setQuestionVote(questionId: string, voted: boolean): Promise<void> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error(t('errors.signedOutRetry'));
  const query = voted
    ? supabase.from('session_question_votes').insert({ question_id: questionId, user_id: userData.user.id })
    : supabase.from('session_question_votes').delete().eq('question_id', questionId).eq('user_id', userData.user.id);
  const { error } = await query;
  if (error) throw new Error(questionMessage(error.message));
}

async function withMine(rows: Omit<AudienceQuestion, 'mine'>[]): Promise<AudienceQuestion[]> {
  const ids = rows.map((row) => row.id);
  const voted = new Set<string>();
  if (ids.length > 0) {
    const { data, error } = await supabase.from('session_question_votes').select('question_id').in('question_id', ids);
    if (error) throw error;
    for (const row of data ?? []) voted.add(row.question_id as string);
  }
  return questionsByVotes(rows.map((row) => ({ ...row, mine: voted.has(row.id) })));
}

function questionMessage(message: string): string {
  if (message.includes('dok predavanje traje')) return t('questions.closed');
  if (message.includes('nisu uključena')) return t('questions.off');
  if (message.includes('duplicate') || message.includes('23505')) return t('questions.once');
  return t('questions.failed');
}
