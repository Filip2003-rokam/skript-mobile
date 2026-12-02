import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Bez ovoga aplikacija pada sa nejasnom greškom iz supabase-js.
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Nedostaju EXPO_PUBLIC_SUPABASE_URL i EXPO_PUBLIC_SUPABASE_ANON_KEY. Kopiraj .env.example u .env i popuni ih, pa ponovo pokreni npx expo start.');
}

// Node render nema window. AsyncStorage ga dira čim Supabase traži sesiju.
const authStorage =
  typeof window === 'undefined'
    ? {
        getItem: () => Promise.resolve(null),
        setItem: () => Promise.resolve(),
        removeItem: () => Promise.resolve(),
      }
    : AsyncStorage;

// Na telefonu nema adrese u pregledaču, pa se sesija čuva u AsyncStorage.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
