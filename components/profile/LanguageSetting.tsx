import { Segmented } from '../ui/Segmented';
import { appLanguage, setAppLanguage, t } from '../../lib/i18n';
import { saveMyLanguage } from '../../lib/services/profileService';

// Jezik se menja odmah, a čuva se i na nalogu da push stiže na istom jeziku.
export function LanguageSetting() {
  return (
    <Segmented
      value={appLanguage()}
      options={[
        { id: 'sr', label: t('language.sr') },
        { id: 'en', label: t('language.en') },
      ]}
      onChange={(id) => {
        const next = id === 'en' ? 'en' : 'sr';
        void setAppLanguage(next);
        saveMyLanguage(next).catch(() => undefined);
      }}
    />
  );
}
