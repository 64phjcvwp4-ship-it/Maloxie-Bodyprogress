import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppLanguage,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  TranslationStrings,
} from './translations';

const LANG_STORAGE_KEY = 'maloxie_language_v1';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationStrings;
  locale: string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
  locale: 'en-US',
});

function detectInitialLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as AppLanguage | null;
    if (saved && saved in TRANSLATIONS) {
      return saved;
    }
    const navLang = (typeof navigator !== 'undefined' ? navigator.language : 'en')
      .toLowerCase()
      .slice(0, 2) as AppLanguage;
    if (navLang in TRANSLATIONS) {
      return navLang;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(detectInitialLanguage);

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const locale = LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.locale || 'en-US';
  const t = TRANSLATIONS[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, locale }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  return useContext(LanguageContext);
}
