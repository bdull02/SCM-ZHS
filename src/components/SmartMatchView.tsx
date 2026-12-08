import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useLanguage } from '../lib/i18n';
import { 
  Sparkles, Sliders, CheckCircle2, MapPin, 
  ArrowRight, Store, Calendar, Users, RefreshCw, X, Compass, ArrowLeft, Star
} from 'lucide-react';
import { AVAILABLE_DESTINATIONS, DestinationItem } from '../data/bookingExtras';

interface SmartMatchViewProps {
  embedded?: boolean;
  onBackToCatalog?: () => void;
}

export const SmartMatchView: React.FC<SmartMatchViewProps> = ({ 
  embedded = false, 
  onBackToCatalog 
}) => {
  const { 
    smartMatchCriteria, 
    setSmartMatchCriteria, 
    executeSmartMatch, 
    smartMatchResults, 
    openDestination,
    initDraftBooking,
    currentUser,
    setRedirectAfterLogin,
    toggleAiDrawer,
    setActiveScreen
  } = useAppStore();
  const { tr } = useLanguage();

  const [hasSearched, setHasSearched] = useState(smartMatchResults.length > 0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [formError, setFormError] = useState('');
  const todayIso = new Date().toISOString().slice(0, 10);

  const handleBookDestination = (dest: any) => {
    initDraftBooking(dest);
    if (!currentUser) {
      setRedirectAfterLogin('booking-confirm');
      setActiveScreen('login');
      return;
    }
    setActiveScreen('booking-confirm');
  };

  const interestsList = [
    'Hidden Spot Alam & Mata Air',
    'Wisata Kuliner Tradisional Osing',
    'Budaya, Heritage & Candi Kuno',
    'Trekking Pegunungan & Sunrise',
    'Workshop Kriya & Keramik Desa'
  ];

  const handleMatch = () => {
    setFormError('');
    if (!smartMatchCriteria.date) {
      setFormError(tr('Tanggal tur wajib diisi terlebih dahulu.', 'Tour date is required first.'));
      return;
    }
    if (smartMatchCriteria.date < todayIso) {
      setFormError(tr('Tanggal tur tidak boleh di masa lalu. Pilih tanggal hari ini atau mendatang.', 'Tour date cannot be in the past. Pick today or a future date.'));
      return;
    }
    if (!Number.isFinite(smartMatchCriteria.participants) || smartMatchCriteria.participants < 1) {
      setFormError(tr('Jumlah peserta minimal 1 orang.', 'Minimum 1 participant is required.'));
      return;
    }
    setIsCalculating(true);
    setTimeout(() => {
      executeSmartMatch();
      setIsCalculating(false);
      setHasSearched(true);
    }, 600);
  };

  return (
    <div className={`${embedded ? 'w-full' : 'min-h-screen bg-[#f8fafc] text-slate-800 pb-24 md:pb-16'}`}>
      
      {/* Standalone Header (only when not embedded) */}
      {!embedded && (
        <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6 pb-2 border-b border-slate-200 flex items-center justify-between">
          <button
            onClick={() => setActiveScreen('explore')}
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#19324d] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{tr('Kembali ke Jelajahi', 'Back to Explore')}</span>
          </button>
          <h1 className="text-base sm:text-lg font-black text-[#19324d]">
            Smart Match AI Engine
          </h1>
          <div className="w-8" />
        </div>
      )}

      <div className={`${embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 md:px-8 pt-6 space-y-6'}`}>
        
        {/* Banner Title & Description */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Smart Search: Demand &amp; Supply Matching</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#19324d] tracking-tight">
              {tr('Pencarian Cerdas Destinasi Wisata & Paket Tur', 'Smart Search for Destinations & Tour Packages')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {tr(
                'Algoritma sistem mencocokkan minat, lokasi, dan budget Anda langsung dengan database destinasi wisata Zamzam Hidden Spot, ketersediaan pemandu BNSP, dan mitra UMKM lokal.',
                'Our matching algorithm pairs your interests, location, and budget directly with Zamzam Hidden Spot destinations, BNSP-certified guide availability, and local MSME partners.'
              )}
            </p>
          </div>

          {onBackToCatalog && (
            <button
              onClick={onBackToCatalog}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-[#19324d] text-xs font-bold rounded-2xl transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              {tr('← Kembali ke Katalog Destinasi', '← Back to Destination Catalog')}
            </button>
          )}
        </div>

        {/* TWO-COLUMN LAYOUT: DEMAND INPUT FORM (LEFT) & TOP-N RESULTS (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT: DEMAND INPUT FORM */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-[#19324d] text-sm sm:text-base flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-500" />
                <span>{tr('Input Kebutuhan Wisata (Demand)', 'Tour Preferences (Demand)')}</span>
              </h3>
              <span className="text-[10px] bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-full font-bold">
                {tr('Filter Cerdas Aktif', 'Smart Filter Active')}
              </span>
            </div>

            {/* Interest */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                {tr('Kategori Minat Wisata', 'Tour Interest Category')}
              </label>
              <select
                value={smartMatchCriteria.interest}
                onChange={(e) => setSmartMatchCriteria({ interest: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#19324d] focus:bg-white transition-colors"
              >
                {interestsList.map((item, idx) => (
                  <option key={idx} value={item}>{item}</option>
                ))}
              </select>
            </div>

            {/* GPS Location Toggle vs Manual Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-red-500" />
                  <span>{tr('Deteksi Lokasi GPS', 'GPS Location Detection')}</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">
                    {smartMatchCriteria.useGps ? tr('GPS Otomatis', 'Auto GPS') : tr('Input Manual', 'Manual Input')}
                  </span>
                  <input
                    type="checkbox"
                    checked={smartMatchCriteria.useGps}
                    onChange={(e) => setSmartMatchCriteria({ useGps: e.target.checked })}
                    className="w-4 h-4 rounded text-[#19324d] focus:ring-0 cursor-pointer accent-[#19324d]"
                  />
                </div>
              </div>

              {!smartMatchCriteria.useGps ? (
                <input
                  type="text"
                  placeholder={tr('Ketik Kota / Wilayah Destinasi', 'Type City / Destination Area')}
                  value={smartMatchCriteria.manualCity}
                  onChange={(e) => setSmartMatchCriteria({ manualCity: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#19324d] focus:bg-white transition-colors"
                />
              ) : (
                <div className="p-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-800 flex items-center gap-2 font-medium">
                  <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="truncate">{tr('GPS Terdeteksi: Radius 15km Purwakarta & Jawa Barat', 'GPS Detected: 15km Radius Purwakarta & West Java')}</span>
                </div>
              )}
            </div>

            {/* Date & Participants */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>{tr('Tanggal Tur', 'Tour Date')}</span>
                </label>
                <input
                  type="date"
                  min={todayIso}
                  value={smartMatchCriteria.date}
                  onChange={(e) => { setSmartMatchCriteria({ date: e.target.value }); setFormError(''); }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#19324d] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  <span>{tr('Jumlah Peserta', 'Participants')}</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={smartMatchCriteria.participants}
                  onChange={(e) => { setSmartMatchCriteria({ participants: Number(e.target.value) }); setFormError(''); }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#19324d] focus:bg-white"
                />
              </div>
            </div>

            {/* Budget Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-700">{tr('Target Budget Tur', 'Target Tour Budget')}</label>
                <span className="text-xs font-black text-[#19324d]">
                  Rp {smartMatchCriteria.budget.toLocaleString('id-ID')}
                </span>
              </div>
              <input
                type="range"
                min={100000}
                max={1500000}
                step={50000}
                value={smartMatchCriteria.budget}
                onChange={(e) => setSmartMatchCriteria({ budget: Number(e.target.value) })}
                className="w-full accent-[#19324d] cursor-pointer"
              />
            </div>

            {/* WEIGHTED SCORING INFO PANEL */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                {tr('Bobot Kalkulasi Algoritma (100%):', 'Algorithm Scoring Weights (100%):')}
              </span>
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <div className="p-1.5 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block">Rating:</span>
                  <span className="font-bold text-amber-600">25%</span>
                </div>
                <div className="p-1.5 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block">{tr('Minat:', 'Interest:')}</span>
                  <span className="font-bold text-amber-600">25%</span>
                </div>
                <div className="p-1.5 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block">{tr('Jarak GPS:', 'GPS Distance:')}</span>
                  <span className="font-bold text-sky-600">15%</span>
                </div>
                <div className="p-1.5 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block">Budget:</span>
                  <span className="font-bold text-emerald-600">15%</span>
                </div>
                <div className="p-1.5 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block">{tr('Riwayat:', 'History:')}</span>
                  <span className="font-bold text-purple-600">10%</span>
                </div>
                <div className="p-1.5 bg-white rounded border border-slate-200">
                  <span className="text-slate-500 block">Response:</span>
                  <span className="font-bold text-blue-600">10%</span>
                </div>
              </div>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700">
                {formError}
              </div>
            )}

            {/* Execute Button */}
            <button
              onClick={handleMatch}
              disabled={isCalculating}
              className="w-full py-3.5 bg-[#19324d] hover:bg-[#122438] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-transform active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isCalculating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
                  <span>Mengkalkulasi Skor Algoritma...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  <span>Jalankan Smart Match Sekarang</span>
                </>
              )}
            </button>
          </div>

          {/* RIGHT: TOP-N RECOMMENDATIONS LIST */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-[#19324d] text-base flex items-center gap-2">
                  <span>Hasil Rekomendasi Destinasi Wisata</span>
                  {smartMatchResults.length > 0 && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                      {smartMatchResults.length} Destinasi
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  Destinasi wisata dari database dengan kesesuaian minat, budget, dan ketersediaan pemandu tertinggi.
                </p>
              </div>
            </div>

            {!hasSearched && smartMatchResults.length === 0 ? (
              <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto border border-amber-200">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h4 className="text-base font-extrabold text-[#19324d]">Siap Mencari Destinasi Wisata Terbaik?</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Tentukan kriteria minat wisata, kota tujuan, dan budget Anda di form sebelah kiri, lalu klik <strong>"Jalankan Smart Match"</strong> untuk menemukan destinasi wisata yang paling sesuai.
                </p>
                <button
                  onClick={handleMatch}
                  className="px-6 py-2.5 bg-[#19324d] hover:bg-[#122438] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Cari Wisata Sekarang
                </button>
              </div>
            ) : smartMatchResults.length === 0 ? (
              <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-red-50 text-[#C94A4A] flex items-center justify-center mx-auto text-2xl border border-red-200">
                  🔍
                </div>
                <h4 className="text-base font-extrabold text-[#19324d]">
                  Tidak Ada Wisata Cocok di Database
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Tidak ditemukan destinasi wisata yang sesuai dengan kata kunci kota/lokasi tersebut. Coba ubah kota tujuan atau aktifkan mode GPS.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {smartMatchResults.map((result, idx) => (
                  <div
                    key={result.destination.id}
                    className="p-5 bg-white rounded-3xl border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all shadow-sm space-y-4"
                  >
                    {/* Top Row: Destination Identity + Match Score Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={result.destination.image}
                          alt={result.destination.title}
                          className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-xs shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-bold border border-blue-200">
                              #{idx + 1} Best Match
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold border border-amber-200">
                              {result.destination.category}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-[#19324d] truncate mt-1">
                            {result.destination.title}
                          </h4>
                          <p className="text-xs text-slate-500 truncate">{result.destination.location}</p>
                          <div className="flex items-center gap-2 mt-1 text-xs flex-wrap">
                            <span className="text-amber-500 font-bold flex items-center gap-0.5">
                              <Star className="w-3.5 h-3.5 fill-amber-400" />
                              <span>{result.destination.rating}</span>
                            </span>
                            <span className="text-slate-400">({result.destination.reviewsCount || 0} ulasan)</span>
                            <span className={`font-semibold text-[11px] px-2 py-0.5 rounded-full ${
                              result.availableGuidesCount > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-[#C94A4A]'
                            }`}>
                              {result.availableGuidesCount > 0
                                ? `✓ ${result.availableGuidesCount} Pemandu Tersedia`
                                : 'Belum ada pemandu tersedia'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Match Score Badge (Percentage) */}
                      <div className="text-right shrink-0">
                        <div className="text-2xl font-black text-emerald-600">
                          {result.matchScore}%
                        </div>
                        <span className="text-[10px] text-slate-500 block font-bold">
                          Kecocokan
                        </span>
                      </div>
                    </div>

                    {/* Breakdown Bar */}
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-[11px] space-y-1.5">
                      <div className="flex justify-between text-slate-500 text-[10px]">
                        <span>Detail Nilai: Rating {result.scoringBreakdown.ratingScore}/25 · Minat {result.scoringBreakdown.interestScore}/25 · Lokasi {result.scoringBreakdown.distanceScore}/15 · Budget {result.scoringBreakdown.budgetScore}/15</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
                        <div style={{ width: `${(result.scoringBreakdown.ratingScore/25)*25}%` }} className="bg-amber-400" title="Rating 25%" />
                        <div style={{ width: `${(result.scoringBreakdown.interestScore/25)*25}%` }} className="bg-orange-500" title="Minat 25%" />
                        <div style={{ width: `${(result.scoringBreakdown.distanceScore/15)*15}%` }} className="bg-sky-500" title="Lokasi 15%" />
                        <div style={{ width: `${(result.scoringBreakdown.budgetScore/15)*15}%` }} className="bg-emerald-500" title="Budget 15%" />
                        <div style={{ width: `${(result.scoringBreakdown.historyScore/10)*10}%` }} className="bg-purple-500" title="Populer 10%" />
                        <div style={{ width: `${(result.scoringBreakdown.responseScore/10)*10}%` }} className="bg-cyan-500" title="Ketersediaan 10%" />
                      </div>
                    </div>

                    {/* Bundling Mitra UMKM */}
                    {result.recommendedUMKM && (
                      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Store className="w-4 h-4 text-amber-600 shrink-0" />
                          <div>
                            <span className="text-[10px] text-amber-900 font-bold uppercase tracking-wider block">
                              Rekomendasi Mitra UMKM Terdekat:
                            </span>
                            <span className="text-xs font-bold text-[#19324d]">
                              {result.recommendedUMKM.name} — {result.recommendedUMKM.featuredProduct}
                            </span>
                          </div>
                        </div>
                        {result.recommendedUMKM.discountVoucher && (
                          <span className="text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full whitespace-nowrap">
                            Diskon {result.recommendedUMKM.discountVoucher}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">Harga Tiket Wisata</span>
                        <span className="text-base font-black text-[#19324d]">
                          Rp {result.destination.unitPrice.toLocaleString('id-ID')} <span className="text-[11px] font-semibold text-slate-500">/ orang</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleAiDrawer(true)}
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                        >
                          Tanya AI
                        </button>

                        <button
                          onClick={() => openDestination(result.destination.id)}
                          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-[#19324d] border border-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                        >
                          Detail
                        </button>

                        <button
                          onClick={() => handleBookDestination(result.destination)}
                          className="px-4 py-2 bg-[#19324d] hover:bg-[#122438] text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 active:scale-98 cursor-pointer"
                        >
                          <span>Booking Wisata Ini</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
