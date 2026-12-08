import { useAppStore } from '../store/useAppStore';

export const isEnglishLanguage = (lang?: string | null): boolean => lang === 'English';

/** Hook ringan untuk terjemahan Bahasa Indonesia / English di seluruh alur aplikasi. */
export function useLanguage() {
  const selectedLanguage = useAppStore((s) => s.selectedLanguage);
  const isEn = isEnglishLanguage(selectedLanguage);
  const tr = (id: string, en: string): string => (isEn ? en : id);
  return { selectedLanguage, isEn, tr };
}

export function trCategory(category: string, isEn: boolean): string {
  if (!isEn) return category;
  const map: Record<string, string> = {
    Semua: 'All',
    'Cagar Budaya': 'Cultural Heritage',
    'Wisata Alam': 'Nature Tours',
    'Air Panas & Curug': 'Hot Springs & Waterfalls',
    'Kuliner & UMKM': 'Culinary & MSMEs',
    'Wisata Alam & Camping': 'Nature & Camping',
    'Kuliner & Kafe': 'Culinary & Cafe',
    'Edukasi & Sejarah': 'Education & History',
    'Budaya & Kuliner': 'Culture & Culinary'
  };
  return map[category] ?? category;
}

export function trBookingStatus(status: string, isEn: boolean): string {
  if (!isEn) {
    const idMap: Record<string, string> = {
      pending_payment: 'Menunggu Pembayaran',
      escrow_locked: 'Menunggu Konfirmasi Pemandu',
      confirmed_by_guide: 'Dikonfirmasi Pemandu',
      in_tour: 'Sedang Berjalan',
      completed: 'Selesai',
      cancelled: 'Dibatalkan',
      expired: 'Kedaluwarsa',
      disputed: 'Sengketa'
    };
    return idMap[status] ?? status;
  }
  const enMap: Record<string, string> = {
    pending_payment: 'Awaiting Payment',
    escrow_locked: 'Awaiting Guide Confirmation',
    confirmed_by_guide: 'Confirmed by Guide',
    in_tour: 'Tour in Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
    expired: 'Expired',
    disputed: 'Disputed'
  };
  return enMap[status] ?? status;
}
