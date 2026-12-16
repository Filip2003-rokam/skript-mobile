import { supabase } from '../supabase';
import { getSession } from './authService';
import { cancelFollowUp, syncFollowUp } from './reminderService';
import { t } from '../i18n';
import { noteWithTopic, type VoiceDraft } from './voiceNoteService';

export type ContactListItem = {
  id: string;
  fullName: string;
  company: string | null;
  note: string | null;
  followUpDate: string | null;
  followUpDone: boolean;
  eventId: string | null;
  eventName: string | null;
  /** U listi se vidi „pozicija · firma“, kao kartica kontakta na webu. */
  jobTitle?: string | null;
};

export type Contact = ContactListItem & {
  jobTitle: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  followUpDraft: string | null;
};

export type ContactWrite = {
  fullName: string;
  jobTitle: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  note: string | null;
  followUpDate: string | null;
  followUpDraft?: string | null;
  followUpDone?: boolean;
  eventId?: string | null;
};

type EventName = { name: string } | { name: string }[] | null;

type ListRow = {
  id: string;
  full_name: string;
  company: string | null;
  note: string | null;
  follow_up_date: string | null;
  follow_up_done: boolean;
  event_id: string | null;
  events: EventName;
  job_title: string | null;
};

type DetailRow = ListRow & {
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  follow_up_draft: string | null;
};

const listColumns = 'id, full_name, job_title, company, note, follow_up_date, follow_up_done, event_id, events(name)';
const detailColumns = `${listColumns}, email, phone, linkedin_url, follow_up_draft`;

function eventName(value: EventName): string | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0]?.name ?? null) : value.name;
}

function listItem(row: ListRow): ContactListItem {
  return {
    id: row.id,
    fullName: row.full_name,
    company: row.company,
    note: row.note,
    followUpDate: row.follow_up_date,
    followUpDone: row.follow_up_done,
    eventId: row.event_id,
    eventName: eventName(row.events),
    jobTitle: row.job_title,
  };
}

function detailItem(row: DetailRow): Contact {
  return {
    ...listItem(row),
    jobTitle: row.job_title,
    email: row.email,
    phone: row.phone,
    linkedinUrl: row.linkedin_url,
    followUpDraft: row.follow_up_draft,
  };
}

export async function listContacts(search?: string): Promise<ContactListItem[]> {
  let query = supabase.from('contacts').select(listColumns).order('full_name', { ascending: true });
  const term = search?.trim().replace(/[%_,]/g, ' ') ?? '';
  if (term) query = query.or(`full_name.ilike.%${term}%,company.ilike.%${term}%,note.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as ListRow[]).map(listItem);
}

export async function getContact(id: string): Promise<Contact | null> {
  const { data, error } = await supabase.from('contacts').select(detailColumns).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? detailItem(data as DetailRow) : null;
}

export async function createContact(data: ContactWrite): Promise<string> {
  const session = await getSession();
  if (!session) throw new Error(t('errors.signedOut'));
  const { data: row, error } = await supabase
    .from('contacts')
    .insert({
      owner_id: session.user.id,
      full_name: data.fullName.trim(),
      job_title: data.jobTitle,
      company: data.company,
      email: data.email,
      phone: data.phone,
      linkedin_url: data.linkedinUrl,
      note: data.note,
      follow_up_date: data.followUpDate,
      follow_up_draft: data.followUpDraft ?? null,
      follow_up_done: data.followUpDone ?? false,
      event_id: data.eventId ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  const id = (row as { id: string }).id;
  await syncFollowUp({
    id,
    fullName: data.fullName,
    followUpDate: data.followUpDate,
    followUpDone: data.followUpDone ?? false,
  }).catch(() => undefined);
  return id;
}

export async function updateContact(id: string, data: Partial<ContactWrite>): Promise<void> {
  const patch: Record<string, string | boolean | null> = {};
  if (data.fullName !== undefined) patch.full_name = data.fullName.trim();
  if (data.jobTitle !== undefined) patch.job_title = data.jobTitle;
  if (data.company !== undefined) patch.company = data.company;
  if (data.email !== undefined) patch.email = data.email;
  if (data.phone !== undefined) patch.phone = data.phone;
  if (data.linkedinUrl !== undefined) patch.linkedin_url = data.linkedinUrl;
  if (data.note !== undefined) patch.note = data.note;
  if (data.followUpDate !== undefined) patch.follow_up_date = data.followUpDate;
  if (data.followUpDraft !== undefined) patch.follow_up_draft = data.followUpDraft;
  if (data.followUpDone !== undefined) patch.follow_up_done = data.followUpDone;
  if (data.eventId !== undefined) patch.event_id = data.eventId;
  const { error } = await supabase.from('contacts').update(patch).eq('id', id);
  if (error) throw error;
  const current = await getContact(id);
  if (current) await syncFollowUp(current).catch(() => undefined);
}

export async function deleteContact(id: string): Promise<void> {
  const { error } = await supabase.from('contacts').delete().eq('id', id);
  if (error) throw error;
  await cancelFollowUp(id).catch(() => undefined);
}

// Kontakt iz glasovne beleške, jednim dodirom posle snimka.
export function createContactFromVoice(draft: VoiceDraft, eventId: string | null): Promise<string> {
  return createContact({
    fullName: draft.fullName,
    jobTitle: draft.jobTitle || null,
    company: draft.company || null,
    email: draft.email || null,
    phone: draft.phone || null,
    linkedinUrl: null,
    note: noteWithTopic(draft.note, draft.topic),
    followUpDate: draft.followUpDate,
    followUpDraft: draft.followUpDraft,
    eventId,
  });
}

// Snimak o nekome koga već imaš: beleška se dopisuje ispod stare. Datum i nacrt samo ako ih je glas doneo.
export async function addVoiceToContact(id: string, draft: VoiceDraft): Promise<void> {
  const existing = await getContact(id);
  if (!existing) throw new Error(t('contact.notFound'));
  const patch: Partial<ContactWrite> = { note: noteWithTopic(draft.note, draft.topic, existing.note) };
  if (draft.followUpDate) patch.followUpDate = draft.followUpDate;
  if (draft.followUpDraft) patch.followUpDraft = draft.followUpDraft;
  await updateContact(id, patch);
}

// Puni podaci za deljenje spiska, istim redom kao u listi.
export async function getContactsForShare(ids: string[]): Promise<Contact[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('contacts').select(detailColumns).in('id', ids).order('full_name', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as DetailRow[]).map(detailItem);
}
