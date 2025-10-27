// types/i18n.ts

// Automatické generování typů z JSON souborů pomocí keyof typeof
import enTranslationsRaw from '../../public/locales/en/translation.json';

// Použijeme EN překlady jako kanonické pro type-safe generování
export const enTranslations = enTranslationsRaw;

// Hlavní typ odvozený přímo z JSON struktury
export type Translations = typeof enTranslations;

// Type-safe utility typ pro přístup k překladům
export type TranslationKey = DeepKeys<Translations>;

// Utility typ pro získání všech možných klíčů z nested objektu
type DeepKeys<T> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends Record<string, unknown>
        ? T[K] extends readonly unknown[]
          ? K | `${K}.${DeepKeys<T[K]>}`
          : `${K}.${DeepKeys<T[K]>}`
        : K;
    }[keyof T & string]
  : never;

// Exportujeme také překlady pro runtime použití
export { enTranslations as translations };
