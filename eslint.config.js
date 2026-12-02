// ESLint za Expo: pravila iz eslint-config-expo. Pokreće se sa npx expo lint.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Edge funkcije su Deno, ne React Native; proverava ih Supabase CLI.
    ignores: ['dist/*', '.expo/*', 'supabase/functions/*'],
  },
  {
    rules: {
      // Ekrani resetuju stanje učitavanja u efektu kad se promeni event (slug). To radi, a prepravka
      // na ključ (key) ili izvedeno stanje je posao za posle odbrane, pa je ovo upozorenje, ne greška.
      'react-hooks/set-state-in-effect': 'warn',
      // TypeScript već proverava šta modul izvozi; ovo pravilo ne čita tipove expo-notifications.
      'import/namespace': 'off',
    },
  },
]);
