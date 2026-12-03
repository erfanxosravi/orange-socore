import React, { createContext, useContext } from 'react';
import { translate, type TranslationKey } from '../engine/i18n';
import type { AppLanguage } from '../engine/types';

interface LanguageContextValue {
  lang: AppLanguage;
  isRtl: boolean;
  setLang: (lang: AppLanguage) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  isRtl: false,
  setLang: () => {},
  t: (key, params) => translate('en', key, params),
});

interface LanguageProviderProps {
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  children: React.ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({
  lang,
  onChangeLang,
  children,
}) => {
  const value: LanguageContextValue = {
    lang,
    isRtl: lang === 'fa',
    setLang: onChangeLang,
    t: (key, params) => translate(lang, key, params),
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
