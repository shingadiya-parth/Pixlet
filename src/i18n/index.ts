import { en, type TranslationDictionary } from './en';

export type LocaleCode = 'en' | 'gu' | 'hi';

const dictionaries: Partial<Record<LocaleCode, TranslationDictionary>> = {
  en,
};

export function getTranslations(locale: LocaleCode = 'en'): TranslationDictionary {
  return dictionaries[locale] ?? en;
}

export const t = getTranslations('en');
