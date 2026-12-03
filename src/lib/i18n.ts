import { useAppStore } from '../store/useAppStore';

export const isEnglishLanguage = (lang?: string | null): boolean => lang === 'English';

/** Hook ringan untuk terjemahan Bahasa Indonesia / English pada halaman wisatawan. */
export function useLanguage() {
  const selectedLanguage = useAppStore((s) => s.selectedLanguage);
  const isEn = isEnglishLanguage(selectedLanguage);
  const tr = (id: string, en: string): string => (isEn ? en : id);
  return { selectedLanguage, isEn, tr };
}
