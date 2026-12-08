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
    'Cagar Budaya Sunda': 'Sundanese Cultural Heritage',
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

const MONTH_ID_TO_EN: Record<string, string> = {
  Januari: 'January',
  Februari: 'February',
  Maret: 'March',
  April: 'April',
  Mei: 'May',
  Juni: 'June',
  Juli: 'July',
  Agustus: 'August',
  September: 'September',
  Oktober: 'October',
  November: 'November',
  Desember: 'December'
};

export function trDateLabel(dateStr: string, isEn: boolean): string {
  if (!isEn || !dateStr) return dateStr;
  let out = dateStr;
  for (const [idM, enM] of Object.entries(MONTH_ID_TO_EN)) {
    if (out.includes(idM)) {
      out = out.replace(idM, enM);
    }
  }
  return out;
}

export function trHighlight(tag: string, isEn: boolean): string {
  if (!isEn) return tag;
  const map: Record<string, string> = {
    'Konsep homey': 'Homey concept',
    'Kopi lokal': 'Local coffee',
    'Nyaman buat WFC': 'WFC-friendly',
    'Area semi-outdoor': 'Semi-outdoor area',
    'Harga terjangkau': 'Affordable prices',
    'Museum digital': 'Digital museum',
    'Edukasi sejarah Sunda': 'Sundanese history education',
    'Diorama interaktif': 'Interactive diorama',
    'Ruangan ber-AC': 'Air-conditioned room',
    'Spot foto modern': 'Modern photo spots',
    'Pemandangan danau dan bukit': 'Lake & hill views',
    'Area camping ground': 'Camping ground area',
    'Pemandangan matahari terbit': 'Sunrise view',
    'Spot piknik keluarga': 'Family picnic spot',
    'Spot foto alam': 'Nature photo spots',
    'Kuliner jadul': 'Traditional street food',
    'Transaksi koin kayu': 'Wooden coin transactions',
    'Nuansa pedesaan': 'Rural ambiance',
    'Spot foto estetik': 'Aesthetic photo spots',
    'Pertunjukan seni tradisional': 'Traditional art performances',
    'Suasana hutan pinus': 'Pine forest atmosphere',
    'Spot foto Instagramable': 'Instagrammable photo spots',
    'Udara sejuk': 'Cool mountain air',
    'Air terjun jernih': 'Crystal clear waterfall',
    'Kolam alami': 'Natural pool',
    'Trekking ringan': 'Light trekking',
    'Sate maranggi autentik': 'Authentic Sate Maranggi',
    'Wisata kuliner': 'Culinary tour',
    'Ramah keluarga': 'Family-friendly'
  };
  return map[tag] ?? tag;
}

export function trTransportBadge(badge: string | undefined, isEn: boolean): string | undefined {
  if (!badge || !isEn) return badge;
  const map: Record<string, string> = {
    'Paling Fleksibel': 'Most Flexible',
    'Cocok Solo Traveler': 'Best for Solo Travelers',
    'Paling Hemat': 'Best Value',
    'Rekomendasi Keluarga': 'Family Favorite',
    'Rombongan Besar': 'Large Group'
  };
  return map[badge] ?? badge;
}

export function trTransportName(name: string, isEn: boolean): string {
  if (!isEn) return name;
  const map: Record<string, string> = {
    'Kendaraan Mandiri / Bertemu di Titik Kumpul': 'Self-Arranged / Meet at Meeting Point',
    'Ojek Wisata Lokal Purwakarta (Driver + Helm SNI)': 'Purwakarta Local Moto-Taxi (Driver + SNI Helmet)'
  };
  return map[name] ?? name;
}

export function trFoodCategory(cat: string, isEn: boolean): string {
  if (!isEn) return cat;
  const map: Record<string, string> = {
    Semua: 'All',
    'Makanan Utama': 'Main Dishes',
    'Minuman & Segaran': 'Drinks & Refreshments',
    'Camilan & Oleh-Oleh': 'Snacks & Souvenirs'
  };
  return map[cat] ?? cat;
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
