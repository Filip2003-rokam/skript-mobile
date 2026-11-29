import AsyncStorage from '@react-native-async-storage/async-storage';

const storageKey = 'pending-event-slug';

export async function rememberEntry(slug: string): Promise<void> {
  await AsyncStorage.setItem(storageKey, slug);
}

/** Da li se čeka ulaz na event, bez brisanja (registracija prikaže zašto pravi nalog). */
export async function peekEntry(): Promise<string | null> {
  return AsyncStorage.getItem(storageKey);
}

export async function takeEntry(): Promise<string | null> {
  const value = await AsyncStorage.getItem(storageKey);
  if (value) await AsyncStorage.removeItem(storageKey);
  return value;
}
