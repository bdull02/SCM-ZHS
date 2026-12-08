import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { trCategory, trHighlight, useLanguage } from '../../lib/i18n';
import { ArrowLeft, MapPin, Users, Store, ShieldCheck, Share2, Tag, Compass, ChevronLeft, ChevronRight } from 'lucide-react';
import { AVAILABLE_DESTINATIONS } from '../../data/bookingExtras';
import { DestinationReviews } from '../DestinationReviews';

/** Detail destinasi: semua isi berasal dari katalog database, sesuai destinasi yang dipilih. */
export const DetailTourScreen: React.FC = () => {
  const {
    currentUser, selectedDestinationId, activeBooking, setActiveScreen, initDraftBooking, setRedirectAfterLogin
  } = useAppStore();
  const { isEn, tr } = useLanguage();

  const dest =
    AVAILABLE_DESTINATIONS.find((d) => d.id === (selectedDestinationId ?? activeBooking.destinationId)) ??
    AVAILABLE_DESTINATIONS[0];
  const [slideIdx, setSlideIdx] = useState(0);

  if (!dest) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-sm text-slate-500">
        Destinasi belum tersedia.
      </div>
    );
  }

  const customGallery = [dest.image, ...(dest.galleryImages ?? [])].filter(Boolean);
  const gallery = customGallery.length > 1
    ? customGallery
    : [
        ...customGallery,
        'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80'
      ].filter(Boolean);
  const currentImg = gallery[slideIdx % gallery.length];

  const handleShare = async () => {
    const data = { title: dest.title, text: `${dest.title} - ${dest.location}`, url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(`${data.text} ${data.url}`);
        window.alert('Tautan disalin.');
      }
    } catch {
      /* dibatalkan pengguna */
    }
  };

  const handleBook = () => {
    initDraftBooking(dest);
    if (!currentUser) {
      setRedirectAfterLogin('booking-confirm');
      setActiveScreen('login');
    } else {
      setActiveScreen('booking-confirm');
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F4F7] text-[#2B2B2B] pb-[160px]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 space-y-5 sm:space-y-6">

        {/* Top bar with back button in the top left */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <button
            onClick={() => setActiveScreen('home')}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#1F3A5F]/40 bg-white text-xs font-bold text-[#2B2B2B] hover:text-[#1F3A5F] shadow-2xs transition-all shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#1F3A5F]" />
            <span>{tr('Kembali', 'Back')}<span className="hidden sm:inline"> {tr('ke Beranda', 'to Home')}</span></span>
          </button>
          <h1 className="text-sm sm:text-lg font-black text-[#2B2B2B] truncate text-center">{tr('Detail Paket Wisata', 'Tour Package Details')}</h1>
          <button onClick={() => void handleShare()} className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#2B2B2B] shadow-2xs transition-colors shrink-0" title="Bagikan">
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Image Slider */}
        <div className="space-y-3">
          <div className="relative aspect-video w-full rounded-3xl overflow-hidden shadow-md bg-slate-200 group">
            <img src={currentImg} alt={dest.title} className="w-full h-full object-cover transition-all duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
            <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-xs font-bold uppercase tracking-wider border border-sky-300 shadow-sm">
              {trCategory(dest.category, isEn)}
            </span>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i - 1 + gallery.length) % gallery.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-800 flex items-center justify-center shadow"
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i + 1) % gallery.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-800 flex items-center justify-center shadow"
              aria-label="Foto berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              {gallery.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all ${idx === slideIdx % gallery.length ? 'w-5 bg-white' : 'w-2 bg-white/60'}`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#19324d]">{dest.title}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
              <span className="text-amber-500 font-bold">
                ⭐ {(dest.ratingAvg ?? 0).toFixed(1)}
                {(dest.reviewsCount ?? 0) > 0 ? ` (${dest.reviewsCount} ${tr('ulasan', 'reviews')})` : ` (${tr('belum ada ulasan', 'no reviews yet')})`}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-red-500" />
                {dest.location}
              </span>
            </div>
          </div>
        </div>

        {/* Ringkasan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 bg-white border border-slate-200 rounded-2xl text-center space-y-1 shadow-sm">
            <Tag className="w-5 h-5 text-sky-600 mx-auto" />
            <span className="text-[10px] text-slate-400 block uppercase font-bold">{tr('Harga / Orang', 'Price / Pax')}</span>
            <span className="text-xs sm:text-sm font-extrabold text-[#19324d]">Rp {dest.unitPrice.toLocaleString('id-ID')}</span>
          </div>
          <div className="p-3.5 bg-white border border-slate-200 rounded-2xl text-center space-y-1 shadow-sm">
            <MapPin className="w-5 h-5 text-indigo-600 mx-auto" />
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Meeting Point</span>
            <span className="text-xs sm:text-sm font-extrabold text-[#19324d] truncate block">
              {dest.meetingPoints[0]?.name ?? tr('Dikonfirmasi pemandu', 'Confirmed by guide')}
            </span>
          </div>
          <div className="p-3.5 bg-white border border-slate-200 rounded-2xl text-center space-y-1 shadow-sm">
            <Compass className="w-5 h-5 text-amber-600 mx-auto" />
            <span className="text-[10px] text-slate-400 block uppercase font-bold">{tr('Kategori', 'Category')}</span>
            <span className="text-xs sm:text-sm font-extrabold text-[#19324d] truncate block">{trCategory(dest.category, isEn)}</span>
          </div>
          <div className="p-3.5 bg-white border border-slate-200 rounded-2xl text-center space-y-1 shadow-sm">
            <Users className="w-5 h-5 text-emerald-600 mx-auto" />
            <span className="text-[10px] text-slate-400 block uppercase font-bold">{tr('Rasio Pemandu', 'Guide Ratio')}</span>
            <span className="text-xs sm:text-sm font-extrabold text-[#19324d]">{tr('1 : 10 peserta', '1 : 10 pax')}</span>
          </div>
        </div>

        {/* Deskripsi */}
        <div className="p-5 bg-white border border-slate-200 rounded-3xl space-y-3 shadow-sm">
          <h3 className="text-base font-bold text-[#19324d]">{tr('Tentang Destinasi', 'About This Destination')}</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">{dest.description}</p>
          {dest.highlights && dest.highlights.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {dest.highlights.map((h) => (
                <span key={h} className="px-2.5 py-1 bg-sky-50 text-sky-700 border border-sky-200 rounded-full text-[11px] font-semibold">
                  {trHighlight(h, isEn)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Titik kumpul */}
        {dest.meetingPoints.length > 0 && (
          <div className="p-5 bg-white border border-slate-200 rounded-3xl space-y-3 shadow-sm">
            <h3 className="text-base font-bold text-[#19324d]">{tr('Titik Kumpul', 'Meeting Points')}</h3>
            <div className="space-y-2.5">
              {dest.meetingPoints.map((mp) => (
                <div key={mp.id} className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-xs font-bold text-[#19324d] block">{mp.name}</span>
                    {mp.desc && <p className="text-xs text-slate-600 mt-0.5">{mp.desc}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Layanan tambahan */}
        <div className="p-5 bg-amber-50 border border-amber-200 rounded-3xl space-y-2">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm font-bold text-amber-950">{tr('Dukung UMKM Lokal', 'Support Local MSMEs')}</h3>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed">
            {tr('Saat memesan, Anda dapat menambahkan kuliner dari mitra UMKM dan transportasi lokal ke dalam booking.', 'While booking, you can add local MSME culinary dishes and transport to your reservation.')}
          </p>
        </div>

        {/* Jaminan */}
        <div className="p-5 bg-white border border-slate-200 rounded-3xl space-y-3 shadow-sm">
          <h3 className="text-base font-bold text-[#19324d]">{tr('Jaminan ZHS', 'ZHS Guarantee')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700 font-medium">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{tr('Pemandu terverifikasi tim ZHS', 'Guides verified by ZHS team')}</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{tr('Dana aman di escrow hingga tur selesai', 'Funds protected in escrow until tour completion')}</span>
            </div>
          </div>
        </div>

        <DestinationReviews destinationDbId={dest.dbId} ratingAvg={dest.ratingAvg} reviewsCount={dest.reviewsCount} />
      </div>

      {/* Bar pemesanan */}
      <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom,0px))] md:bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t-2 border-slate-200 dark:border-slate-800 px-3 sm:px-6 py-2.5 sm:py-3 shadow-2xl z-[60]">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] text-[#7A818C] font-bold uppercase block tracking-wider">{tr('Mulai dari', 'Starting from')}</span>
            <span className="text-sm sm:text-xl font-extrabold text-[#1F3A5F] dark:text-white truncate block">
              Rp {dest.unitPrice.toLocaleString('id-ID')} <span className="text-[10px] sm:text-xs font-semibold text-[#7A818C]">{tr('/ orang', '/ pax')}</span>
            </span>
          </div>
          <button
            onClick={handleBook}
            className="px-4 sm:px-6 py-2.5 sm:py-3 bg-[#1F3A5F] hover:bg-[#162B46] text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-2xl shadow-md active:scale-95 transition-all shrink-0"
          >
            {tr('PESAN SEKARANG', 'BOOK NOW')}
          </button>
        </div>
      </div>
    </div>
  );
};
