import { supabase } from '../supabase';
import { parseRecapContent, type RecapContent } from '../web/recap';

export async function getEventRecap(eventId: string): Promise<RecapContent | null> {
  const { data, error } = await supabase.from('event_recaps').select('content').eq('event_id', eventId).maybeSingle();
  if (error) throw error;
  return parseRecapContent(data?.content);
}
