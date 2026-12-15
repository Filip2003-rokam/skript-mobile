import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (eventId: string) => `skript.networkAsked.${eventId}`;

export async function networkWasAsked(eventId: string): Promise<boolean> {
  return (await AsyncStorage.getItem(key(eventId))) === '1';
}

export async function markNetworkAsked(eventId: string): Promise<void> {
  await AsyncStorage.setItem(key(eventId), '1');
}
