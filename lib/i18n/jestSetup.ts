// Testovi proveravaju srpske tekstove, bez obzira na jezik računara.
import i18n from './index';

// jest.mock traži require u fabrici, import ovde ne radi.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

void i18n.changeLanguage('sr');
