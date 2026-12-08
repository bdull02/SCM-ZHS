import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { trCategory, trHighlight, useLanguage } from '../lib/i18n';
import { Guide, MOCK_GUIDES, MOCK_UMKM } from '../data/mockData';
import { AVAILABLE_DESTINATIONS } from '../data/bookingExtras';
import { getGuideTestimonials, syncFromServerBridge, syncLocalGuidesToMock } from '../services/localDemoBridge';
import { loadCatalog } from '../services/catalogService';
import { 
  Search, MapPin, Star, Sparkles, ShieldCheck, Store, 
  ArrowRight, CheckCircle2, ArrowLeft, SlidersHorizontal,
  Compass, Users, Clock, Tag, X
} from 'lucide-react';
import { SmartMatchView } from './SmartMatchView';

interface TourCardData {
  id: string;
  title: string;
  category: 'Cagar Budaya' | 'Wisata Alam' | 'Air Panas & Curug' | 'Kuliner & UMKM';
  guide: string;
  location: string;
  rating: string;
  reviewsCount: number;
  pricePerPerson: number;
  image: string;
  highlights: string[];
  screenTarget: 'detail-tour' | 'detail-destinasi';
}

export const ExploreScreen: React.FC = () => {
  const { setActiveScreen, openDestination, startBooking, setBookingDate } = useAppStore();
  const { isEn, tr } = useLanguage();
  const [exploreMode, setExploreMode] = useState<'catalog' | 'smart-search'>('catalog');
  const [activeCategory, setActiveCategory] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<'populer' | 'rating' | 'harga'>('populer');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [maxBudget, setMaxBudget] = useState<number | null>(null);
  const [inspectedGuide, setInspectedGuide] = useState<Guide | null>(null);
  const [syncTick, setSyncTick] = useState(0);
  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    syncLocalGuidesToMock();
    void Promise.all([loadCatalog(), syncFromServerBridge()]).then(() => {
      setSyncTick((t) => t + 1);
    });
  }, []);
  void syncTick;

  const categories = [
    'Semua', 
    'Cagar Budaya', 
    'Wisata Alam', 
    'Air Panas & Curug', 
    'Kuliner & UMKM'
  ];

  const categoryOf = (raw: string): TourCardData['category'] => {
    const c = raw.toLowerCase();
    if (c.includes('budaya') || c.includes('sejarah') || c.includes('heritage')) return 'Cagar Budaya';
    if (c.includes('air panas') || c.includes('curug')) return 'Air Panas & Curug';
    if (c.includes('kuliner') || c.includes('umkm')) return 'Kuliner & UMKM';
    return 'Wisata Alam';
  };

  // Daftar tur berasal dari tabel `destinations` (dimuat saat aplikasi dibuka)
  const exploreTours: TourCardData[] = AVAILABLE_DESTINATIONS.map((d) => ({
    id: d.id,
    title: d.title,
    category: categoryOf(d.category),
    guide: tr('Pemandu Terverifikasi ZHS', 'ZHS Verified Guide'),
    location: d.location,
    rating: d.rating.split('/')[0],
    reviewsCount: d.reviewsCount ?? 0,
    pricePerPerson: d.unitPrice,
    image: d.image,
    highlights: d.highlights?.length ? d.highlights : [d.category],
    screenTarget: 'detail-tour'
  }));

  const filteredTours = exploreTours
    .filter((item) => {
      const matchCat = activeCategory === 'Semua' || item.category === activeCategory;
      const matchBudget = maxBudget === null || item.pricePerPerson <= maxBudget;
      const matchQuery = 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.guide.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchBudget && matchQuery;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') return parseFloat(b.rating) - parseFloat(a.rating);
      if (sortBy === 'harga') return a.pricePerPerson - b.pricePerPerson;
      return b.reviewsCount - a.reviewsCount; // populer
    });

  const handleSelectTour = (tour: TourCardData) => {
    openDestination(tour.id);
    if (selectedDate) {
      setBookingDate(selectedDate);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F4F7] text-[#2B2B2B] pb-24 md:pb-16">
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        
        {/* Mode Toggle: Header and Single Smart Search AI Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#1F3A5F]/10">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#2B2B2B] tracking-tight">
              {tr('Eksplorasi Wisata Nusantara', 'Explore Nusantara Tours')}
            </h1>
            <p className="text-xs text-[#7A818C]">
              {tr('Temukan paket tur terkurasi atau gunakan rekomendasi pintar AI berbasis minat dan lokasi', 'Find curated tour packages or use AI smart recommendations based on your interests')}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {exploreMode === 'smart-search' ? (
              <button
                onClick={() => setExploreMode('catalog')}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 bg-[#1F3A5F] text-white shadow-sm hover:bg-[#162B46]"
              >
                <Compass className="w-4 h-4 text-[#F5B97A]" />
                <span>{tr('Kembali ke Katalog Wisata', 'Back to Tour Catalog')}</span>
              </button>
            ) : (
              <button
                onClick={() => setExploreMode('smart-search')}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 bg-[#1F3A5F] hover:bg-[#162B46] text-white shadow-md active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-[#F5B97A] animate-pulse" />
                <span>{tr('Gunakan Smart Search AI', 'Use AI Smart Search')}</span>
              </button>
            )}
          </div>
        </div>

        {exploreMode === 'smart-search' ? (
          <SmartMatchView embedded={true} onBackToCatalog={() => setExploreMode('catalog')} />
        ) : (
          <>
            {/* HERO SEARCH & FILTER CONTAINER */}
            <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 space-y-4 shadow-sm">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-[#1F3A5F] uppercase tracking-wider block">
                    ZAM ZAM HIDDEN SPOT EXPLORER
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#2B2B2B]">
                    {tr('Temukan Spot Wisata & Pemandu Resmi', 'Discover Hidden Spots & Licensed Guides')}
                  </h2>
                </div>

                {/* GPS anchor badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2F4F7] border border-slate-200 text-xs font-semibold text-[#2B2B2B] w-fit">
                  <MapPin className="w-3.5 h-3.5 text-[#1F3A5F]" />
                  <span>{tr('Area:', 'Area:')} <strong>Purwakarta &amp; {tr('Jawa Barat', 'West Java')}</strong></span>
                </div>
              </div>

              {/* Search Input Box */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Search className="w-4 h-4 text-[#1F3A5F]" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('Cari cagar budaya, curug, air panas, atau nama pemandu...', 'Search heritage sites, waterfalls, hot springs, or guides...')}
                  className="w-full pl-10 pr-4 py-3 bg-[#F2F4F7] border border-slate-300 rounded-2xl text-xs sm:text-sm text-[#2B2B2B] placeholder:text-[#7A818C] focus:outline-none focus:border-[#1F3A5F] focus:bg-white transition-all shadow-inner"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs text-[#7A818C] hover:text-[#2B2B2B]"
                  >
                    Clear
                  </button>
                )}
              </div>

          {/* Filter Tanggal & Anggaran Maksimal (Budget) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
            <div className="sm:col-span-4 bg-[#F2F4F7] border border-slate-200 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#1F3A5F] whitespace-nowrap">
                {tr('Jadwal:', 'Date:')}
              </span>
              <input
                type="date"
                min={todayIso}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#2B2B2B] focus:outline-none w-full"
              />
            </div>
            <div className="sm:col-span-8 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#7A818C] mr-1">
                {tr('Anggaran:', 'Budget:')}
              </span>
              {[
                { label: tr('Semua Harga', 'Any Price'), val: null },
                { label: '≤ Rp 50rb', val: 50000 },
                { label: '≤ Rp 100rb', val: 100000 },
                { label: '≤ Rp 200rb', val: 200000 }
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setMaxBudget(b.val)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    maxBudget === b.val
                      ? 'bg-[#1F3A5F] text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-[#2B2B2B]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills & Sort */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
            {/* Category pills (Wrapped on mobile to eliminate horizontal scrolling/slide) */}
            <div className="flex flex-wrap gap-2 pt-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    activeCategory === cat
                      ? 'bg-[#1F3A5F] text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-[#2B2B2B]'
                  }`}
                >
                  {trCategory(cat, isEn)}
                </button>
              ))}
            </div>

            {/* Sort chips with high-contrast active indicator */}
            <div className="flex items-center gap-1.5 text-xs shrink-0 flex-wrap pt-1 md:pt-0">
              <span className="text-[#7A818C] font-semibold mr-1 flex items-center gap-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#1F3A5F]" />
                {tr('Urutkan:', 'Sort by:')}
              </span>
              {(['populer', 'rating', 'harga'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`px-3 py-1.5 rounded-xl font-bold capitalize transition-all ${
                    sortBy === s
                      ? 'bg-[#1F3A5F] !text-white border border-[#1F3A5F] shadow-xs'
                      : 'text-[#2B2B2B] hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  {s === 'populer' ? tr('Terpopuler', 'Popular') : s === 'rating' ? 'Rating' : tr('Harga', 'Price')}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* SECTION 1: DAFTAR TUR & DESTINASI WISATA (Grid 1 on Mobile, 3 on Desktop) */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-[#2B2B2B]">
                {tr('Spot Wisata Terkurasi', 'Curated Tour Spots')}
              </h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F5B97A]/20 text-[#1F3A5F] border border-[#F5B97A]/40 font-bold shrink-0">
                {filteredTours.length} {tr('Spot', 'Spots')}
              </span>
            </div>

            <div className="text-xs text-[#2F6B3A] font-semibold flex items-center gap-1.5 self-start sm:self-auto">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2F6B3A] shrink-0" />
              <span>{tr('Perlindungan Escrow 100%', '100% Escrow Protection')}</span>
            </div>
          </div>

          {filteredTours.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3 shadow-sm">
              <div className="text-3xl">🔍</div>
              <h4 className="font-bold text-[#2B2B2B] text-base">{tr('Tidak Ada Spot yang Cocok', 'No Matching Spots Found')}</h4>
              <p className="text-xs text-[#7A818C] max-w-sm mx-auto">
                {tr('Coba ubah kata kunci pencarian atau pilih kategori "Semua" untuk melihat seluruh destinasi terkurasi ZHS.', 'Try adjusting your search keywords or select "All" to view all ZHS curated destinations.')}
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('Semua');
                  setMaxBudget(null);
                }}
                className="px-4 py-2 bg-[#1F3A5F] text-white text-xs font-bold rounded-full"
              >
                {tr('Reset Filter', 'Reset Filters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTours.map((tour) => (
                <div
                  key={tour.id}
                  onClick={() => handleSelectTour(tour)}
                  className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md hover:border-[#19324d]/40 transition-all flex flex-col justify-between cursor-pointer group"
                >
                  {/* Image with Badges */}
                  <div>
                    <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-slate-100">
                      <img
                        src={tour.image}
                        alt={tour.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0F172A]/90 backdrop-blur-md text-[10px] font-extrabold !text-white border border-white/20 shadow-md">
                        {trCategory(tour.category, isEn)}
                      </span>

                      <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-xs font-bold text-white shadow-sm">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span>{tour.rating}</span>
                      </div>

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-1.5 text-[11px] text-white">
                        <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        <span className="truncate drop-shadow">{tour.location}</span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 space-y-2.5">
                      <h4 className="font-extrabold text-[#19324d] text-base leading-snug group-hover:text-sky-700 transition-colors line-clamp-2">
                        {tour.title}
                      </h4>

                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="text-[11px] font-semibold text-slate-700">{tr('Pemandu:', 'Guide:')}</span>
                        <span className="font-bold text-[#19324d] flex items-center gap-1">
                          {tour.guide}
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        </span>
                      </div>

                      {/* Highlights */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {tour.highlights.map((h, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium"
                          >
                            ✓ {trHighlight(h, isEn)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer with Price and CTA */}
                  <div className="p-4 sm:p-5 pt-0">
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-[#7A818C] font-medium block">
                          {tr('Tiket & Pemandu Mulai', 'Tickets & Guide From')}
                        </span>
                        <span className="text-base font-black text-[#1F3A5F]">
                          Rp {tour.pricePerPerson.toLocaleString('id-ID')}
                          <span className="text-[10px] font-normal text-[#7A818C] ml-1">{tr('/org', '/pax')}</span>
                        </span>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTour(tour);
                        }}
                        className="px-4 py-2 bg-[#1F3A5F] hover:bg-[#162B46] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-xs active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>{tr('Pesan', 'Book')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 2: SUPPLY POOL PEMANDU WISATA TERVERIFIKASI */}
        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>SUPPLY POOL BERLISENSI BNSP & HPI</span>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#19324d]">
                Pemandu Wisata Lokal Terverifikasi
              </h3>
              <p className="text-xs text-slate-500">
                Pemandu resmi yang lolos verifikasi berkas, kompetensi lapangan, dan dilindungi kode etik ZHS.
              </p>
            </div>

            <button
              onClick={() => setExploreMode('smart-search')}
              className="text-xs font-bold text-[#19324d] hover:text-sky-700 flex items-center gap-1 underline underline-offset-4 self-start sm:self-auto cursor-pointer"
            >
              <span>Cocokkan via Smart Search AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MOCK_GUIDES.map((guide) => (
              <div
                key={guide.id}
                className="bg-[#f8fafc] border border-slate-200 rounded-2xl p-4 flex flex-col justify-between hover:border-[#19324d]/30 transition-all space-y-3"
              >
                <div>
                  <div className="flex items-start gap-3 mb-2.5">
                    <img
                      src={guide.avatar}
                      alt={guide.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-300 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <h4 className="font-extrabold text-[#19324d] text-sm truncate">
                          {guide.name}
                        </h4>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className={`ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                          guide.isAvailable === false
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {guide.isAvailable === false ? 'Offline' : 'Online'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">{guide.location}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                        <span className="text-amber-500 font-bold flex items-center gap-0.5">
                          ⭐ {guide.rating > 0 ? guide.rating.toFixed(1) : '0.0'}
                        </span>
                        <span className="text-slate-400">({guide.reviewsCount} ulasan)</span>
                        <span className="text-emerald-700 font-medium">• {guide.completedTours} tur</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {guide.bio}
                  </p>

                  <div className="flex flex-wrap gap-1 mt-2.5">
                    <span className="text-[9px] px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#19324d] font-semibold">
                      Sejak {guide.joinedAt || 'Desember 2026'}
                    </span>
                    {guide.specialties.slice(0, 2).map((sp, idx) => (
                      <span
                        key={idx}
                        className="text-[9px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="text-[9px] text-slate-400 block font-medium">Tarif Pemandu</span>
                    <span className="text-xs font-black text-[#19324d]">
                      Rp {guide.pricePerDay.toLocaleString('id-ID')}/hari
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInspectedGuide(guide)}
                      className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-[#19324d] border border-slate-300 font-bold text-[11px] rounded-full transition-all cursor-pointer"
                    >
                      Testimoni
                    </button>
                    <button
                      type="button"
                      onClick={() => startBooking(guide)}
                      className="px-3.5 py-1.5 bg-[#19324d] hover:bg-[#122438] text-white font-bold text-xs rounded-full shadow-2xs transition-all active:scale-95 cursor-pointer"
                    >
                      Pilih Pemandu
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: KEMITRAAN UMKM KULINER & KRIYA LOKAL */}
        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold mb-1">
                <Store className="w-3.5 h-3.5 text-amber-600" />
                <span>KEMITRAAN UMKM & VOUCHER DISKON</span>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#19324d]">
                Mitra UMKM Lokal & Storytelling Budaya
              </h3>
              <p className="text-xs text-slate-500">
                Pemesanan tur Anda langsung menyokong kuliner khas dan produk kerajinan tangan warga lokal.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MOCK_UMKM.map((umkm) => (
              <div
                key={umkm.id}
                className="bg-[#f8fafc] border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#19324d]/30 transition-all"
              >
                <div>
                  <div className="h-36 relative overflow-hidden bg-slate-100">
                    <img src={umkm.image} alt={umkm.name} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-md bg-white/90 backdrop-blur-md text-[10px] font-bold text-[#19324d] shadow-sm">
                      {umkm.category}
                    </span>
                    {umkm.discountVoucher && (
                      <span className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-md bg-[#19324d] text-white text-[10px] font-extrabold shadow">
                        Kupon: {umkm.discountVoucher}
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h4 className="font-extrabold text-[#19324d] text-sm">{umkm.name}</h4>
                    <p className="text-[11px] text-sky-800 font-semibold flex items-center gap-1">
                      <Tag className="w-3 h-3 text-sky-600" />
                      <span>{umkm.featuredProduct}</span>
                    </p>
                    <p className="text-xs text-slate-600 italic leading-relaxed pt-1">
                      "{umkm.storytelling}"
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px] font-medium">{umkm.location}</span>
                  <span className="text-emerald-700 font-bold text-[11px] flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>MOU Resmi</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* DANA AMAN TERJAGA BANNER */}
        <div className="p-4 sm:p-5 bg-sky-50 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-3xl flex items-start sm:items-center gap-3.5 shadow-sm">
          <ShieldCheck className="w-6 h-6 text-[#B8860B] shrink-0 mt-0.5 sm:mt-0" />
          <div className="flex-1">
            <strong className="block text-sm font-black !text-slate-900 dark:!text-white">
              Jaminan Transaksi Dana Aman Terjaga (Escrow Protection)
            </strong>
            <p className="text-[11px] !text-slate-700 dark:!text-slate-300 font-medium leading-snug mt-0.5">
              Seluruh pembayaran disimpan di Rekening Bersama ZHS dan baru dicairkan ke pemandu wisata setelah kunjungan Anda terverifikasi selesai di lokasi. Pengembalian 100% jika dibatalkan H-3.
            </p>
          </div>
        </div>
          </>
        )}

      </div>

      {/* MODAL PROFIL & TESTIMONI PEMANDU */}
      {inspectedGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={inspectedGuide.avatar}
                  alt={inspectedGuide.name}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-400 shrink-0"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-black text-base text-[#19324d]">{inspectedGuide.name}</h3>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500">{inspectedGuide.location}</p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs">
                    <span className="text-amber-500 font-bold">
                      ★ {inspectedGuide.rating > 0 ? inspectedGuide.rating.toFixed(1) : '0.0'} ({inspectedGuide.reviewsCount} ulasan)
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-700 font-semibold">{inspectedGuide.completedTours} Tur Tuntas</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedGuide(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 pr-1 flex-1 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Bergabung sejak:</span>
                  <strong className="text-[#19324d]">{inspectedGuide.joinedAt || 'Desember 2026'}</strong>
                </div>
                <p className="text-slate-600 leading-relaxed">{inspectedGuide.bio}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {inspectedGuide.certifications.map((c, idx) => (
                    <span key={idx} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                      ✓ {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#19324d]">
                  Testimoni Wisatawan Lain
                </h4>
                {(() => {
                  const list = getGuideTestimonials(inspectedGuide.id);
                  if (list.length === 0) {
                    return (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center text-slate-400 italic text-[11px]">
                        Belum ada testimoni dari wisatawan lain untuk pemandu ini.
                      </div>
                    );
                  }
                  return list.map((t) => (
                    <div key={t.id} className="p-3 bg-white border border-slate-200 rounded-2xl space-y-1 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img src={t.touristAvatar} alt={t.touristName} className="w-6 h-6 rounded-full object-cover" />
                          <strong className="text-xs text-[#19324d]">{t.touristName}</strong>
                        </div>
                        <span className="text-amber-500 font-bold text-xs">★ {t.rating}/5</span>
                      </div>
                      <p className="text-xs text-slate-600 italic">"{t.comment}"</p>
                      <span className="text-[10px] text-slate-400 block">{t.destinationTitle} • {t.completedAt}</span>
                    </div>
                  ));
                })()}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 shrink-0 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] text-slate-400 block">Tarif Pemandu</span>
                <strong className="text-sm font-black text-[#19324d]">
                  Rp {inspectedGuide.pricePerDay.toLocaleString('id-ID')}/hari
                </strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  const g = inspectedGuide;
                  setInspectedGuide(null);
                  startBooking(g);
                }}
                className="px-5 py-2.5 bg-[#19324d] hover:bg-[#122438] text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer"
              >
                Pilih Pemandu Ini →
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
