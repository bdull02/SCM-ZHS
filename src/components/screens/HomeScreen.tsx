import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useLanguage, trCategory } from '../../lib/i18n';
import { Bell, Search, Star, ArrowRight, MapPin, Sparkles, ShieldCheck } from 'lucide-react';
import { AVAILABLE_DESTINATIONS } from '../../data/bookingExtras';

export const HomeScreen: React.FC = () => {
  const { currentUser, setActiveScreen, notifications, openDestination } = useAppStore();
  const { tr, isEn } = useLanguage();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Rekomendasi wisata yang banyak dipilih (diurutkan berdasarkan ulasan dan rating)
  const catalog = [...AVAILABLE_DESTINATIONS].sort((a, b) => ((b.reviewsCount ?? 0) * (b.ratingAvg ?? 0)) - ((a.reviewsCount ?? 0) * (a.ratingAvg ?? 0)));
  const featured = catalog[0];
  const tourSpots = catalog.slice(0, 6).map((d) => ({
    id: d.id,
    title: d.title,
    location: d.location,
    rating: (d.reviewsCount ?? 0) > 0
      ? `${(d.ratingAvg ?? 0).toFixed(1)}/5 (${d.reviewsCount} ${tr('ulasan', 'reviews')})`
      : `${(d.ratingAvg ?? 0).toFixed(1)}/5`,
    priceWeekday: `Rp ${d.unitPrice.toLocaleString('id-ID')}`,
    category: d.category,
    image: d.image
  }));

  return (
    <div className="min-h-screen bg-[#F2F4F7] text-[#2B2B2B] pb-20 md:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        
        {/* Greeting Banner */}
        <div className="pt-2 flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-xl sm:text-2xl font-black text-[#2B2B2B] tracking-tight">
              {currentUser ? `${tr('Halo', 'Hello')}, ${currentUser.name} 👋` : tr('Selamat datang, Sobat Wisata 👋', 'Welcome, Traveler 👋')}
            </h1>
            <p className="text-xs text-[#7A818C] font-medium mt-0.5">
              {tr('Platform reservasi tur cagar budaya dan hidden spot nusantara bergaransi Escrow 100% aman', 'Heritage & hidden spot tour booking platform with 100% safe Escrow protection')}
            </p>
          </div>
          <button
            onClick={() => setActiveScreen('notifications')}
            className="relative p-2.5 bg-white border border-slate-200 rounded-xl shadow-xs hover:border-[#1F3A5F]/40 transition-colors ml-3 shrink-0"
            aria-label="Notifikasi"
          >
            <Bell className="w-5 h-5 text-[#1F3A5F]" />
            {/* Badge notifikasi belum dibaca */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#C94A4A] text-white text-[9px] font-extrabold rounded-full flex items-center justify-center shadow">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* SEARCH BAR */}
        <div 
          onClick={() => setActiveScreen('explore')}
          className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 flex items-center gap-3 cursor-pointer hover:border-[#1F3A5F]/60 transition-all shadow-xs"
        >
          <Search className="w-5 h-5 text-[#1F3A5F]" />
          <span className="text-xs sm:text-sm text-[#7A818C] font-medium">
            {tr('Cari booking, nama cagar budaya, atau jadwal tur...', 'Search bookings, heritage sites, or tour schedules...')}
          </span>
        </div>

        {/* UNGGULAN HERO BANNER (Full-Bleed Luxury Visual) */}
        <div 
          onClick={() => featured && openDestination(featured.id)}
          className="relative h-52 sm:h-72 rounded-3xl overflow-hidden shadow-xl cursor-pointer group border border-slate-200"
        >
          <img
            src={featured?.image ?? 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80'}
            alt={featured?.title ?? 'Jelajahi Indonesia'}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1F3A5F]/95 via-[#1F3A5F]/40 to-transparent" />
          
          <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#F5B97A] text-[#1F3A5F] text-[10px] font-black uppercase tracking-wider shadow-md">
            {tr('PILIHAN UTAMA', 'TOP PICK')}
          </span>

          <div className="absolute bottom-5 left-5 right-5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5B97A] block mb-1">
              {trCategory(featured?.category ?? 'Cagar Budaya', isEn)}
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-white leading-tight drop-shadow-md">
              {tr('Jelajahi Pesona Nusantara', 'Explore Nusantara Wonders')} <br />
              {tr('Bersama Pemandu Berlisensi Resmi', 'With Officially Licensed Guides')}
            </h2>
            <p className="text-xs text-slate-200 mt-1.5 flex items-center gap-1">
              <span>{featured ? tr(`Lihat detail paket ${featured.title}`, `View ${featured.title} package details`) : tr('Telusuri destinasi', 'Browse destinations')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F5B97A]" />
            </p>
          </div>
        </div>

        {/* REKOMENDASI WISATA YANG BANYAK DIPILIH */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-[#2B2B2B]">
                {tr('Rekomendasi Wisata yang Banyak Dipilih', 'Most Popular Recommended Destinations')}
              </h3>
              <p className="text-xs text-[#7A818C]">
                {tr('Pilihan destinasi terpopuler berdasarkan penilaian wisatawan nusantara', 'Top-rated destinations chosen by travelers')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tourSpots.map((spot) => (
              <div
                key={spot.id}
                onClick={() => openDestination(spot.id)}
                className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-3.5 flex gap-3 sm:gap-3.5 hover:shadow-lg hover:border-[#1F3A5F]/40 transition-all cursor-pointer group"
              >
                {/* Preview Image */}
                <div className="w-24 sm:w-32 h-24 sm:h-32 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <img
                    src={spot.image}
                    alt={spot.title}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
                  />
                </div>

                {/* Info Card */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F5B97A]/20 text-[#1F3A5F] border border-[#F5B97A]/40">
                      {trCategory(spot.category, isEn)}
                    </span>
                    <h4 className="font-extrabold text-[#2B2B2B] text-sm leading-snug line-clamp-2 mt-1.5 group-hover:text-[#1F3A5F] transition-colors">
                      {spot.title}
                    </h4>
                    <p className="text-[10px] text-[#7A818C] line-clamp-1 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#1F3A5F] shrink-0" />
                      <span>{spot.location}</span>
                    </p>
                    <div className="flex items-center gap-1 text-[10px] text-[#E0A93A] font-bold mt-1">
                      <Star className="w-3 h-3 fill-[#E0A93A]" />
                      <span>{spot.rating}</span>
                    </div>
                  </div>

                  {/* Pricing info & CTA button */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] text-[#7A818C] block font-medium">{tr('Harga / org', 'Price / pax')}</span>
                      <span className="text-xs font-black text-[#1F3A5F]">
                        {spot.priceWeekday}
                      </span>
                    </div>

                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        openDestination(spot.id);
                      }}
                      className="px-3 py-1.5 bg-[#1F3A5F] hover:bg-[#162B46] text-white text-[10px] font-extrabold rounded-xl shadow-xs transition-colors"
                    >
                      {tr('Telusuri', 'Explore')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};