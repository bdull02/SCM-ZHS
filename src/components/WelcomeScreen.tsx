import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { AVAILABLE_DESTINATIONS } from '../data/bookingExtras';
import { LogoZH } from './LogoZH';
import { 
  ShieldCheck, Compass, Store, 
  ArrowRight, CheckCircle2, ChevronRight, Star, MapPin,
  Calendar, Users, Search, Download, BookOpen, Sparkles
} from 'lucide-react';

export const WelcomeScreen: React.FC = () => {
  const { setActiveScreen, openDestination } = useAppStore();
  const [searchLocation, setSearchLocation] = useState('');
  const [activeCategoryTab, setActiveCategoryTab] = useState<'Semua' | 'Cagar Budaya' | 'Wisata Alam' | 'Air Panas'>('Semua');

  // Destinasi rekomendasi yang banyak dipilih (rating & review tertinggi)
  const popularSpots = [...AVAILABLE_DESTINATIONS]
    .sort((x, y) => ((y.reviewsCount ?? 0) * (y.ratingAvg ?? 0)) - ((x.reviewsCount ?? 0) * (x.ratingAvg ?? 0)))
    .slice(0, 4)
    .map((d) => ({
      id: d.id,
      title: d.title,
      location: d.location,
      price: `Rp ${d.unitPrice.toLocaleString('id-ID')}`,
      rating: (d.ratingAvg ?? 0).toFixed(1),
      reviewsCount: d.reviewsCount ?? 0,
      image: d.image,
      category: d.category
    }));

  const handleDownloadGuideBook = () => {
    // Membuka / mengunduh buku panduan mitra pemandu ZHS
    const link = document.createElement('a');
    link.href = '#';
    link.setAttribute('download', 'Buku-Panduan-Mitra-Pemandu-ZHS.pdf');
    alert('Mengunduh Buku Panduan Resmi Mitra Pemandu ZHS (Format PDF). Pastikan Anda membaca regulasi tur cagar budaya dan sistem proteksi escrow.');
  };

  return (
    <div className="min-h-screen w-full bg-[#FFFFF0] text-[#0F172A] flex flex-col justify-between relative selection:bg-[#B8860B] selection:text-white">
      
      {/* HERO SECTION: TRAVELOKA STYLE WITH FULL-BLEED BACKGROUND IMAGE & FLOATING SEARCH CARD */}
      <div className="relative w-full min-h-[460px] sm:min-h-[500px] flex items-center justify-center overflow-hidden">
        {/* Full-bleed background imagery */}
        <img
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80"
          alt="Keindahan Alam Nusantara"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105"
        />
        {/* Gradient dark overlay for readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/75 via-[#0F172A]/60 to-[#0F172A]/85 backdrop-blur-[1px]" />

        {/* Hero Content Container */}
        <div className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-10 pb-16 flex flex-col items-center text-center">
          
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[#FFFFF0] text-xs font-bold tracking-wide mb-4 shadow-lg animate-in fade-in">
            <Sparkles className="w-4 h-4 text-[#B8860B]" />
            <span>Platform Reservasi Tur Cagar Budaya & Hidden Spot Nusantara</span>
          </div>

          {/* Heading */}
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight max-w-3xl drop-shadow-md">
            Pilihan Utama untuk Jelajahi Pesona Tersembunyi Indonesia
          </h2>
          <p className="text-slate-200 text-xs sm:text-sm mt-2 max-w-2xl drop-shadow">
            Reservasi tur autentik terverifikasi bersama Pemandu Resmi Berlisensi BNSP dengan proteksi rekening bersama Escrow 100% Aman.
          </p>

          {/* FLOATING TRAVELOKA-STYLE CARD (Full-featured search & booking preview widget) */}
          <div className="w-full mt-7 bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 sm:p-6 text-left transition-all">
            
            {/* Category tabs on top of card (2-col grid on mobile to eliminate horizontal slide/scroll) */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => setActiveCategoryTab('Semua')}
                className={`px-3 py-2 sm:px-4 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 ${
                  activeCategoryTab === 'Semua'
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                <span className="truncate">Semua Destinasi</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategoryTab('Cagar Budaya')}
                className={`px-3 py-2 sm:px-4 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 ${
                  activeCategoryTab === 'Cagar Budaya'
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                <span className="truncate">Cagar Budaya</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategoryTab('Wisata Alam')}
                className={`px-3 py-2 sm:px-4 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 ${
                  activeCategoryTab === 'Wisata Alam'
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                <span className="truncate">Wisata Alam</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategoryTab('Air Panas')}
                className={`px-3 py-2 sm:px-4 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 ${
                  activeCategoryTab === 'Air Panas'
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                <span className="truncate">Air Panas</span>
              </button>
            </div>

            {/* Traveloka Style 3-Column Search Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mt-4 items-center">
              
              {/* Col 1: Destination / Spot Name */}
              <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-[#B8860B]/60 transition-colors">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Kota, Tujuan, atau Spot Budaya
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <MapPin className="w-4 h-4 text-[#B8860B] shrink-0" />
                  <input
                    type="text"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    placeholder="Contoh: Purwakarta, Situ Buleud, Curug..."
                    className="w-full bg-transparent text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Col 2: Date Selector */}
              <div className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-[#B8860B]/60 transition-colors">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Jadwal Tur
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <Calendar className="w-4 h-4 text-[#B8860B] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                    Pilih Tanggal Tersedia
                  </span>
                </div>
              </div>

              {/* Col 3: Pax / Peserta */}
              <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-[#B8860B]/60 transition-colors">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Peserta
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <Users className="w-4 h-4 text-[#B8860B] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#0F172A]">
                    1 - 10 Orang
                  </span>
                </div>
              </div>

              {/* Col 4: Search Button (Gold ResortLux CTA) */}
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={() => setActiveScreen('explore')}
                  className="w-full py-3.5 px-4 bg-[#B8860B] hover:bg-[#996F08] active:scale-95 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Cari Tur</span>
                </button>
              </div>

            </div>

            {/* Micro badges below search row */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1 font-semibold text-[#0F172A]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Garansi Escrow 100% Aman</span>
                </span>
                <span className="flex items-center gap-1 font-semibold text-[#0F172A]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Pemandu Berlisensi BNSP</span>
                </span>
                <span className="flex items-center gap-1 font-semibold text-[#0F172A]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Bundling Kuliner UMKM</span>
                </span>
              </div>

              <span className="text-[10px] text-[#B8860B] font-bold">
                ★ 4.9/5 Rating Kepuasan Wisatawan
              </span>
            </div>

          </div>

        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-12 z-10">
        
        {/* REKOMENDASI WISATA YANG BANYAK DIPILIH (REVISED TITLE & REMOVED "LIHAT SEMUA KATALOG") */}
        <div className="space-y-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-tight">
              Rekomendasi Wisata yang Banyak Dipilih
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Destinasi favorit wisatawan nusantara dengan ulasan dan kepuasan tertinggi
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularSpots.map((spot) => (
              <div
                key={spot.id}
                onClick={() => openDestination(spot.id)}
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs hover:shadow-xl hover:border-[#B8860B]/50 transition-all cursor-pointer group flex flex-col justify-between"
              >
                {/* Preview Gambar Spot Wisata */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={spot.image}
                    alt={spot.title}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700"
                  />
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#0F172A]/85 backdrop-blur-xs !text-white text-[10px] font-bold flex items-center gap-1 shadow-sm">
                    <Star className="w-3 h-3 text-[#B8860B] fill-[#B8860B]" />
                    <span>{spot.rating} ({spot.reviewsCount})</span>
                  </div>
                  <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0F172A]/90 backdrop-blur-xs !text-white text-[9px] font-extrabold uppercase tracking-wider border border-white/20 shadow-xs">
                    {spot.category}
                  </span>
                </div>

                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] text-sm line-clamp-1 group-hover:text-[#B8860B] transition-colors">
                      {spot.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                      <MapPin className="w-3 h-3 text-[#B8860B] shrink-0" />
                      <span>{spot.location}</span>
                    </p>
                  </div>
                  
                  {/* Pricing info & CTA */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] text-slate-400 block font-medium">Mulai dari</span>
                      <span className="text-xs font-black text-[#0F172A]">
                        {spot.price} <span className="text-[10px] font-normal text-slate-400">/org</span>
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#B8860B] group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                      <span>Telusuri</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3 CORE VALUE PILLARS RESORTLUX */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
          
          {/* Pillar 1: Escrow Protection */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-emerald-300 hover:shadow-lg transition-all shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                100% Aman
              </span>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Dana Aman Terjaga (Escrow)
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1.5">
                Pembayaran Anda disimpan di rekening penampung bersama ZHS. Dana baru dicairkan ke pemandu setelah verifikasi tur selesai di lokasi.
              </p>
            </div>
          </div>

          {/* Pillar 2: BNSP Guide */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#B8860B]/50 hover:shadow-lg transition-all shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFFF0] text-[#B8860B] flex items-center justify-center border border-[#B8860B]/30">
                <Compass className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#B8860B]/10 text-[#B8860B]">
                Rasio 1:10
              </span>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Pemandu Resmi BNSP
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1.5">
                Pemandu wisata bersertifikasi resmi dan paham cagar budaya lokal. Rekomendasi 1 pemandu per 10 orang menjamin pengalaman trip tetap intim dan aman.
              </p>
            </div>
          </div>

          {/* Pillar 3: UMKM Bundling & Transport */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-sky-300 hover:shadow-lg transition-all shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-200">
                <Store className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-100 text-sky-900">
                Mitra Lokal
              </span>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                Kemitraan UMKM & Transport
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-1.5">
                Dukungan langsung ekonomi desa lewat bundling kuliner khas daerah (Sate Maranggi, oleh-oleh) serta armada transportasi siap antar-jemput.
              </p>
            </div>
          </div>

        </div>

      </main>

      {/* FOOTER BAR */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 z-10 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-[11px] font-semibold text-slate-600">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Escrow Resmi</span>
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pemandu BNSP</span>
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mitra UMKM</span>
            </span>
            <button
              onClick={handleDownloadGuideBook}
              className="text-[#B8860B] hover:underline flex items-center gap-1 font-bold ml-2"
            >
              <Download className="w-3 h-3" />
              <span>Buku Panduan Pemandu (PDF)</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            © 2026 Zamzam Hidden Spot Booking. Seluruh hak cipta dilindungi.
          </p>
        </div>
      </footer>

    </div>
  );
};