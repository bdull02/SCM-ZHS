import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useLanguage } from '../lib/i18n';
import { AVAILABLE_DESTINATIONS } from '../data/bookingExtras';
import { downloadGuideBookPdf } from '../lib/guideBook';
import { ensureDemoWithdrawalExists, fetchDemoWithdrawals, getLocalGuideState, registerLocalGuideAccount } from '../services/localDemoBridge';
import { QrScannerBox } from './QrScannerBox';
import { 
  UserCheck, ShieldCheck, Calendar, DollarSign, 
  TrendingUp, CheckCircle2, MessageSquare, QrCode, 
  AlertCircle, Users, MapPin, Clock, ArrowRight,
  Settings, Star, Check, X, Wallet, ChevronRight, RefreshCw,
  Compass, CheckSquare, Square, Download, FileText, AlertTriangle,
  Play, Lock, Sparkles, Phone, Award
} from 'lucide-react';

export const GuideDashboard: React.FC = () => {
  const { 
    currentUser, 
    userBookings, 
    guideAvailability, 
    setGuideAvailability,
    guideWithdrawableBalance, 
    withdrawGuideBalance, 
    guideValidateQr, 
    guideManagedDestinations,
    setGuideManagedDestinations,
    updateGuidePricingSettings,
    refreshLocalSync,
    openDirectChat,
    markTourCompleted,
    setActiveBookingById,
    setActiveScreen,
    signIn,
    logout,
    darkMode
  } = useAppStore();
  const { tr } = useLanguage();

  const localGuide = currentUser ? getLocalGuideState(currentUser.id) : undefined;
  const [activeTab, setActiveTab] = useState<'tours' | 'chat' | 'destinations' | 'pricing' | 'reviews'>('tours');
  const [dailyRate, setDailyRate] = useState(localGuide?.pricePerDay ?? 350000);
  const [coverageArea, setCoverageArea] = useState(localGuide?.location ?? 'Purwakarta, Subang & Bandung Barat');
  const [maxPax, setMaxPax] = useState(localGuide?.maxPax ?? 10);
  const [pricingSaved, setPricingSaved] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrFeedback, setQrFeedback] = useState<{ success?: boolean; message?: string } | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawBank, setWithdrawBank] = useState('BCA');
  const [withdrawAcc, setWithdrawAcc] = useState('');
  const [withdrawHolder, setWithdrawHolder] = useState(currentUser?.name ?? '');
  const [withdrawAmount, setWithdrawAmount] = useState(String(guideWithdrawableBalance || ''));
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawHistory, setWithdrawHistory] = useState<Array<{
    id: string; bank: string; account: string; holder: string; amount: number; status: string; date: string;
  }>>(() => {
    if (typeof window === 'undefined' || !currentUser) return [];
    try {
      const raw = window.localStorage.getItem(`zhs_guide_withdrawals_${currentUser.id}`);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });

  // CV Pemandu Builder State
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [cvSavedMsg, setCvSavedMsg] = useState('');
  const [cvForm, setCvForm] = useState(() => {
    const fallback = {
      fullName: currentUser?.name ?? 'Pemandu ZHS',
      location: localGuide?.location ?? 'Purwakarta, Subang & Bandung Barat',
      specialties: (localGuide?.specialties ?? ['Budaya & Sejarah', 'Wisata Alam']).join(', '),
      languages: (localGuide?.languages ?? ['Indonesia', 'Sunda', 'Inggris']).join(', '),
      experience: localGuide?.bio ?? 'Mitra pemandu resmi bersertifikat BNSP dengan pengalaman mendampingi wisata budaya & alam.',
      certifications: (localGuide?.certifications ?? ['Lisensi BNSP', 'Mitra Terverifikasi ZHS']).join(', ')
    };
    if (typeof window === 'undefined' || !currentUser) return fallback;
    try {
      const raw = window.localStorage.getItem(`zhs_guide_cv_${currentUser.id}`);
      return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
    } catch { return fallback; }
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQrModalOpen(false);
        setWithdrawModalOpen(false);
        setCvModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sinkronkan riwayat penarikan lama (mis. WD-...) ke localDemoBridge & /api/demo-sync agar langsung tampil di Admin
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'pemandu') return;
    withdrawHistory.forEach((w) => {
      if (w.id.startsWith('WD-')) {
        ensureDemoWithdrawalExists({
          id: w.id,
          guide_id: currentUser.id,
          guide_name: currentUser.name,
          amount: w.amount,
          bank_name: w.bank,
          account_holder: w.holder || currentUser.name,
          account_number: w.account,
          status: w.status.toLowerCase().includes('ditransfer') ? 'processed' : w.status.toLowerCase().includes('ditolak') ? 'rejected' : 'requested',
          created_at: new Date().toISOString(),
          processed_at: null,
          admin_note: null
        });
      }
    });
    const bridgeWds = fetchDemoWithdrawals().filter((w) => w.guide_id === currentUser.id);
    if (bridgeWds.length > 0) {
      const mapped = bridgeWds.map((w) => ({
        id: w.id,
        bank: w.bank_name,
        account: w.account_number,
        holder: w.account_holder,
        amount: w.amount,
        status: w.status === 'processed' ? 'Sudah Ditransfer' : w.status === 'rejected' ? 'Ditolak (Dana Dikembalikan)' : 'Menunggu Admin',
        date: new Date(w.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      }));
      setWithdrawHistory(mapped);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`zhs_guide_withdrawals_${currentUser.id}`, JSON.stringify(mapped));
      }
    }
  }, [currentUser?.id]);

  // Guide destination selections state
  const [selectedDests, setSelectedDests] = useState<string[]>(
    guideManagedDestinations && guideManagedDestinations.length > 0
      ? guideManagedDestinations
      : ['situ-buleud', 'pasir-langlang', 'curug-tilu', 'gracia-spa']
  );
  useEffect(() => {
    if (guideManagedDestinations && guideManagedDestinations.length > 0) {
      setSelectedDests(guideManagedDestinations);
    }
  }, [guideManagedDestinations]);

  // Pastikan akun pemandu selalu terdaftar & tersinkron di katalog pemandu untuk wisatawan
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'pemandu') return;
    const validIds = selectedDests.filter((id) => AVAILABLE_DESTINATIONS.some((d) => d.id === id));
    registerLocalGuideAccount({
      id: currentUser.id,
      name: currentUser.name,
      avatar: currentUser.avatar,
      isAvailable: guideAvailability,
      destinationIds: validIds.length > 0 ? validIds : selectedDests,
      pricePerDay: dailyRate,
      location: coverageArea,
      maxPax
    });
  }, [currentUser, guideAvailability, selectedDests, dailyRate, coverageArea, maxPax]);

  useEffect(() => {
    const t = setInterval(() => {
      void refreshLocalSync();
    }, 4000);
    return () => clearInterval(t);
  }, [refreshLocalSync]);
  const [destSavedSuccess, setDestSavedSuccess] = useState(false);

  // Active bookings where guide is assigned
  const activeTours = userBookings.filter(
    b => b.status === 'confirmed_by_guide' || b.status === 'in_tour'
  );
  const completedTours = userBookings.filter(b => b.status === 'completed');
  // Permintaan baru: sudah dibayar (dana di escrow), menunggu konfirmasi pemandu
  const pendingRequests = userBookings.filter(b => b.status === 'escrow_locked');

  // Total escrow locked in active & pending tours
  const escrowLockedAmount = [...activeTours, ...pendingRequests].reduce((acc, b) => acc + b.totalAmount, 0);

  // Real statistics computed from actual completed & rated tours (starts from 0)
  const ratedTours = completedTours.filter((t) => typeof t.reviewRating === 'number' && t.reviewRating > 0);
  const avgRatingNum = ratedTours.length > 0
    ? ratedTours.reduce((acc, t) => acc + (t.reviewRating || 0), 0) / ratedTours.length
    : 0;
  const avgRatingText = avgRatingNum.toFixed(1);
  const totalGuideBookings = userBookings.filter((b) => b.status !== 'pending_payment').length;
  const respondedBookings = userBookings.filter((b) => b.status !== 'pending_payment' && b.status !== 'escrow_locked').length;
  const responseRate = totalGuideBookings > 0 ? Math.round((respondedBookings / totalGuideBookings) * 100) : 0;
  const satisfactionPct = avgRatingNum > 0 ? Math.round((avgRatingNum / 5) * 100) : 0;

  const processQrCode = async (rawQr: string) => {
    if (!rawQr.trim()) return;
    const res = await guideValidateQr(rawQr.trim());
    setQrFeedback(res);
    if (res.success) {
      setTimeout(() => {
        setQrModalOpen(false);
        setQrInput('');
        setQrFeedback(null);
      }, 1800);
    }
  };

  const handleValidateQr = async (e: React.FormEvent) => {
    e.preventDefault();
    await processQrCode(qrInput);
  };

  const handleWithdraw = () => {
    if (guideWithdrawableBalance <= 0) return;
    setWithdrawAmount(String(guideWithdrawableBalance));
    setWithdrawHolder(currentUser?.name ?? '');
    setWithdrawError('');
    setWithdrawModalOpen(true);
  };

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    const amt = Number(withdrawAmount);
    if (!withdrawBank.trim() || !withdrawAcc.trim() || !withdrawHolder.trim()) {
      setWithdrawError('Nama bank, nomor rekening, dan nama pemilik wajib diisi.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setWithdrawError('Nominal penarikan harus lebih dari Rp 0.');
      return;
    }
    if (amt > guideWithdrawableBalance) {
      setWithdrawError(`Nominal melebihi saldo tersedia (Rp ${guideWithdrawableBalance.toLocaleString('id-ID')}).`);
      return;
    }
    const res = await withdrawGuideBalance(amt, {
      bank: withdrawBank.trim(),
      account: withdrawAcc.trim(),
      holder: withdrawHolder.trim()
    });
    if (!res.ok) {
      setWithdrawError(res.error || 'Gagal mengajukan penarikan dana.');
      return;
    }
    const bridgeWds = currentUser ? fetchDemoWithdrawals().filter((w) => w.guide_id === currentUser.id) : [];
    const mapped = bridgeWds.map((w) => ({
      id: w.id,
      bank: w.bank_name,
      account: w.account_number,
      holder: w.account_holder,
      amount: w.amount,
      status: w.status === 'processed' ? 'Sudah Ditransfer' : w.status === 'rejected' ? 'Ditolak (Dana Dikembalikan)' : 'Menunggu Admin',
      date: new Date(w.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    }));
    const nextHist = mapped.length > 0 ? mapped : [{
      id: `WD-${Date.now().toString().slice(-6)}`,
      bank: withdrawBank.trim(),
      account: withdrawAcc.trim(),
      holder: withdrawHolder.trim(),
      amount: amt,
      status: 'Menunggu Admin',
      date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    }, ...withdrawHistory];
    setWithdrawHistory(nextHist);
    if (typeof window !== 'undefined' && currentUser) {
      window.localStorage.setItem(`zhs_guide_withdrawals_${currentUser.id}`, JSON.stringify(nextHist));
    }
    setWithdrawModalOpen(false);
    setWithdrawSuccess(true);
    setTimeout(() => setWithdrawSuccess(false), 4000);
  };

  const handleSaveCv = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined' && currentUser) {
      window.localStorage.setItem(`zhs_guide_cv_${currentUser.id}`, JSON.stringify(cvForm));
    }
    setCvSavedMsg('CV pemandu berhasil disimpan! Klik "Unduh / Buka CV" untuk melihat hasilnya.');
  };

  const handleDownloadCv = () => {
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"/><title>CV Pemandu - ${cvForm.fullName}</title><style>body{font-family:Arial,sans-serif;max-width:760px;margin:32px auto;padding:24px;color:#0f172a;line-height:1.6}h1{margin:0 0 4px;color:#19324d}.sub{color:#b8860b;font-weight:bold;margin-bottom:20px}.box{background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin-bottom:16px}h3{margin:0 0 8px;color:#19324d;font-size:14px;text-transform:uppercase}</style></head><body><h1>${cvForm.fullName}</h1><div class="sub">Mitra Pemandu Resmi Zamzam Hidden Spot • ${cvForm.location}</div><div class="box"><h3>Ringkasan Pengalaman</h3><p>${cvForm.experience}</p></div><div class="box"><h3>Keahlian &amp; Spesialisasi</h3><p>${cvForm.specialties}</p></div><div class="box"><h3>Bahasa yang Dikuasai</h3><p>${cvForm.languages}</p></div><div class="box"><h3>Sertifikasi</h3><p>${cvForm.certifications}</p></div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CV-Pemandu-${cvForm.fullName.replace(/\s+/g, '-')}.html`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleToggleDestination = (destId: string) => {
    setDestSavedSuccess(false);
    const next = selectedDests.includes(destId)
      ? selectedDests.filter(id => id !== destId)
      : [...selectedDests, destId];
    setSelectedDests(next);
    void setGuideManagedDestinations(next);
  };

  const handleSaveDestinations = () => {
    setGuideManagedDestinations(selectedDests);
    setDestSavedSuccess(true);
    setTimeout(() => setDestSavedSuccess(false), 4000);
  };

  const handleSelectAllDestinations = () => {
    setDestSavedSuccess(false);
    setSelectedDests(AVAILABLE_DESTINATIONS.map(d => d.id));
  };

  const handleDeselectAllDestinations = () => {
    setDestSavedSuccess(false);
    setSelectedDests([]);
  };

  // Find the primary active tour to feature on the hero card
  const primaryTour = activeTours[0];

  if (!currentUser || currentUser.role !== 'pemandu') {
    return (
      <div className="min-h-screen bg-[#F2F4F7] dark:bg-[#0E1A2B] text-[#2B2B2B] dark:text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-[#111C2E] p-8 rounded-3xl border border-slate-200 dark:border-white/10 text-center space-y-5 shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-[#E0A93A] border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center mx-auto text-3xl shadow-xs">
            🛡️
          </div>
          <div>
            <h2 className="text-xl font-black text-[#1F3A5F] dark:text-white">
              {tr('Akses Khusus Mitra Pemandu', 'Guide Partner Access Only')}
            </h2>
            <p className="text-xs text-[#7A818C] dark:text-slate-300 mt-2 leading-relaxed">
              {tr('Dashboard Operasional ini terpisah khusus untuk akun', 'This Operational Dashboard is reserved for official')} <strong>{tr('Mitra Pemandu', 'Guide Partner')}</strong> {tr('resmi BNSP. Anda saat ini masuk dengan akun', 'BNSP accounts. You are currently signed in as a')} <strong>{tr('Wisatawan', 'Tourist')}</strong> ({currentUser?.name || tr('Pengunjung', 'Visitor')}).
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              onClick={() => setActiveScreen('home')}
              className="w-full py-3 bg-[#1F3A5F] hover:bg-[#162B46] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer"
            >
              {tr('Kembali ke Beranda Wisatawan', 'Back to Tourist Home')}
            </button>
            <button
              onClick={async () => {
                await signIn('pemandu@zamzam.id', '12345678');
              }}
              className="w-full py-3 bg-[#E0A93A] hover:bg-[#c9952e] text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
            >
              {tr('Beralih ke Akun Pemandu (Kang Asep)', 'Switch to Guide Account (Kang Asep)')}
            </button>
            <button
              onClick={() => {
                logout();
                setActiveScreen('login');
              }}
              className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#7A818C] dark:text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              {tr('Keluar & Masuk Akun Lain', 'Sign Out & Switch Account')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F4F7] dark:bg-[#0E1A2B] text-[#2B2B2B] dark:text-slate-100 pb-28 md:pb-16 selection:bg-[#F5B97A] selection:text-[#1F3A5F] transition-colors">
      
      {/* =========================================================================
          1. RESORTLUX COMMAND HEADER (Integrated Luxury Pemandu Hub)
          ========================================================================= */}
      <section className={`border-b transition-colors ${
        darkMode 
          ? 'bg-[#111C2E] text-white border-white/10 shadow-lg' 
          : 'bg-white text-[#2B2B2B] border-slate-200 shadow-xs'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            
            {/* Guide Profile & Credentials */}
            <div className="flex items-start sm:items-center gap-4">
              <div 
                onClick={() => setActiveScreen('profile')}
                className="relative cursor-pointer group shrink-0"
                title="Buka Pengaturan Profil Pemandu"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#F5B97A] group-hover:border-amber-400 shadow-md transition-all group-hover:scale-105">
                  <img
                    src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'}
                    alt="Guide Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className={`w-4 h-4 rounded-full border-2 absolute -bottom-1 -right-1 transition-colors ${
                  darkMode ? 'border-[#111C2E]' : 'border-white'
                } ${guideAvailability ? 'bg-[#2F6B3A] animate-pulse' : 'bg-[#7A818C]'}`} />
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border transition-colors ${
                    darkMode 
                      ? 'bg-[#F5B97A]/20 text-[#F5B97A] border-[#F5B97A]/35' 
                      : 'bg-[#F5B97A]/15 text-[#1F3A5F] border-[#F5B97A]/40'
                  }`}>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1F3A5F] dark:text-[#F5B97A]" />
                    <span>{tr('Lisensi BNSP #ID-BNSP-889', 'BNSP License #ID-BNSP-889')}</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border transition-colors ${
                    darkMode 
                      ? 'bg-[#2F6B3A]/20 text-emerald-300 border-[#2F6B3A]/35' 
                      : 'bg-[#2F6B3A]/10 text-[#2F6B3A] border-[#2F6B3A]/30'
                  }`}>
                    <UserCheck className="w-3.5 h-3.5 text-[#2F6B3A] dark:text-emerald-400" />
                    <span>{tr('Mitra Terverifikasi ZHS', 'ZHS Verified Partner')}</span>
                  </span>
                </div>

                <h1 className={`text-xl sm:text-2xl font-black tracking-tight truncate ${
                  darkMode ? 'text-white' : 'text-[#2B2B2B]'
                }`}>
                  {currentUser?.name || 'Kang Asep Somantri, S.Pd'}
                </h1>

                <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${
                  darkMode ? 'text-slate-300' : 'text-[#7A818C]'
                }`}>
                  <span className="flex items-center gap-1 text-[#E0A93A] font-bold">
                    <Star className="w-3.5 h-3.5 fill-[#E0A93A] text-[#E0A93A]" />
                    <span>{avgRatingText} {tr('Rating Kepuasan', 'Satisfaction Rating')}</span>
                  </span>
                  <span className={`${darkMode ? 'text-slate-600' : 'text-slate-300'} hidden sm:inline`}>•</span>
                  <span>{completedTours.length} {tr('Tur Tuntas', 'Completed Tours')}</span>
                  <span className={`${darkMode ? 'text-slate-600' : 'text-slate-300'} hidden sm:inline`}>•</span>
                  <span className="truncate max-w-xs">{tr('Jangkauan:', 'Coverage:')} {coverageArea}</span>
                </div>
              </div>
            </div>

            {/* Operational Switch & QR Trigger */}
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
              
              {/* Online/Offline Sliding Segmented Switch */}
              <div 
                role="radiogroup"
                aria-label="Status Ketersediaan Pemandu"
                className={`relative p-1 rounded-2xl flex items-center shadow-inner border transition-colors w-52 sm:w-56 select-none ${
                  darkMode 
                    ? 'bg-slate-900/90 border-slate-700/80' 
                    : 'bg-slate-200/70 border-slate-300/80'
                }`}
              >
                {/* Smooth Animated Sliding Indicator Pill */}
                <div 
                  aria-hidden="true"
                  className="absolute inset-1 pointer-events-none"
                >
                  <div 
                    className={`w-1/2 h-full rounded-xl shadow-md transition-all duration-300 ease-out flex items-center justify-center ${
                      guideAvailability
                        ? 'translate-x-0 bg-[#2F6B3A] shadow-emerald-950/30'
                        : 'translate-x-full bg-[#1F3A5F] shadow-slate-950/40'
                    }`}
                  />
                </div>

                {/* Online Button */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={guideAvailability}
                  onClick={() => void setGuideAvailability(true)}
                  className={`relative z-10 w-1/2 py-2 px-3 rounded-xl text-xs font-black transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                    guideAvailability
                      ? 'text-white'
                      : darkMode 
                        ? 'text-slate-400 hover:text-slate-200' 
                        : 'text-[#7A818C] hover:text-[#2B2B2B]'
                  }`}
                  title="Aktifkan status Online untuk menerima pesanan tur baru"
                >
                  <span className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                    guideAvailability ? 'bg-white animate-pulse' : 'bg-slate-400'
                  }`} />
                  <span>ONLINE</span>
                </button>

                {/* Offline Button */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={!guideAvailability}
                  onClick={() => void setGuideAvailability(false)}
                  className={`relative z-10 w-1/2 py-2 px-3 rounded-xl text-xs font-black transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                    !guideAvailability
                      ? 'text-white'
                      : darkMode 
                        ? 'text-slate-400 hover:text-slate-200' 
                        : 'text-[#7A818C] hover:text-[#2B2B2B]'
                  }`}
                  title="Ubah ke Offline saat sedang istirahat"
                >
                  <span className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                    !guideAvailability ? 'bg-white' : 'bg-slate-400'
                  }`} />
                  <span>OFFLINE</span>
                </button>
              </div>

              {/* Fast QR Check-In Action Button */}
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="px-4 py-2.5 bg-[#1F3A5F] hover:bg-[#162B46] active:scale-98 text-white font-extrabold text-xs rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 border border-[#1F3A5F]/30"
              >
                <QrCode className="w-4 h-4 text-[#F5B97A]" />
                <span>{tr('Validasi E-Tiket QR', 'Validate QR E-Ticket')}</span>
              </button>

            </div>

          </div>
        </div>
      </section>

      {/* =========================================================================
          2. CORE METRICS & COMMAND CARDS (Balanced 3 Pillars)
          ========================================================================= */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* CARD 1: DOMPET & KEUANGAN ESCROW */}
          <div className="bg-white dark:bg-[#172B46] border border-slate-200/90 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-[#7A818C] dark:text-slate-400 mb-2">
                <span className="font-extrabold uppercase tracking-wider text-[11px] text-[#1F3A5F] dark:text-[#F5B97A]">
                  {tr('Dompet & Saldo Escrow', 'Wallet & Escrow Balance')}
                </span>
                <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#2F6B3A] dark:text-emerald-400">
                  <Wallet className="w-4 h-4" />
                </span>
              </div>

              <div className="text-2xl sm:text-3xl font-black text-[#2B2B2B] dark:text-white">
                Rp {guideWithdrawableBalance.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-[#7A818C] dark:text-slate-400 mt-0.5">
                {tr('Saldo siap dicairkan langsung ke rekening bank Anda', 'Balance ready to withdraw directly to your bank account')}
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleWithdraw}
                disabled={guideWithdrawableBalance <= 0}
                className="w-full py-2.5 bg-[#2F6B3A] hover:bg-[#25572e] disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer active:scale-98 disabled:cursor-not-allowed"
              >
                {tr('Tarik Saldo ke Rekening', 'Withdraw to Bank Account')}
              </button>

              {withdrawSuccess && (
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-[#2F6B3A]/40 rounded-xl text-[11px] text-[#2F6B3A] dark:text-emerald-300 text-center font-bold animate-in fade-in">
                  {tr('✓ Permintaan penarikan dana tercatat dan sedang diproses!', '✓ Withdrawal request recorded and being processed!')}
                </div>
              )}

              {withdrawHistory.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    {tr('Riwayat Penarikan Terbaru', 'Recent Withdrawal History')}
                  </span>
                  {withdrawHistory.slice(0, 2).map((w) => (
                    <div key={w.id} className="p-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between text-[10px]">
                      <div>
                        <span className="font-bold text-[#2B2B2B] dark:text-white block">{w.bank} • {w.account}</span>
                        <span className="text-slate-400">{w.id} • {w.date}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-[#1F3A5F] dark:text-[#F5B97A] block">Rp {w.amount.toLocaleString('id-ID')}</span>
                        <span className="text-amber-600 font-bold">{w.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Escrow Locked Indicator */}
              <div className="p-3 bg-[#F5B97A]/15 dark:bg-slate-800/80 border border-[#F5B97A]/30 dark:border-slate-700 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#1F3A5F] dark:text-[#F5B97A]" />
                  <span className="text-[11px] font-bold text-[#2B2B2B] dark:text-slate-300">
                    {tr('Tertahan di Escrow:', 'Held in Escrow:')}
                  </span>
                </div>
                <span className="text-xs font-black text-[#1F3A5F] dark:text-[#F5B97A]">
                  Rp {escrowLockedAmount.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setActiveScreen('guide-dispute')}
                  className="text-[11px] font-bold text-[#7A818C] dark:text-slate-400 hover:text-[#C94A4A] dark:hover:text-[#C94A4A] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C94A4A]" />
                  <span>{tr('Ajukan Dispute Escrow', 'File Escrow Dispute')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScreen('help-center')}
                  className="text-[11px] font-bold text-[#1F3A5F] dark:text-[#F5B97A] hover:underline cursor-pointer"
                >
                  FAQ & SOP →
                </button>
              </div>
            </div>
          </div>

          {/* CARD 2: SPOTLIGHT TUR HARI INI */}
          <div className="bg-white dark:bg-[#172B46] border border-slate-200/90 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-[#7A818C] dark:text-slate-400 mb-2">
                <span className="font-extrabold uppercase tracking-wider text-[11px] text-[#1F3A5F] dark:text-[#F5B97A]">
                  {tr('Sesi Tur Hari Ini', "Today's Tour Session")}
                </span>
                <span className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-[#3A7BD5] dark:text-sky-400">
                  <Calendar className="w-4 h-4" />
                </span>
              </div>

              {primaryTour ? (
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/40 text-[#1F3A5F] dark:text-sky-300 text-[10px] font-bold">
                    {primaryTour.status === 'in_tour' ? tr('● Tur Berlangsung', '● Tour in Progress') : tr('Siap Berangkat', 'Ready to Depart')}
                  </span>
                  <h4 className="font-black text-sm sm:text-base text-[#2B2B2B] dark:text-white line-clamp-1">
                    {primaryTour.title}
                  </h4>
                  <p className="text-[11px] text-[#7A818C] dark:text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C94A4A] shrink-0" />
                    <span className="truncate">{primaryTour.meetingPoint} ({primaryTour.participants} {tr('Orang', 'Pax')})</span>
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-base font-black text-[#2B2B2B] dark:text-white">
                    {tr('Tidak Ada Tur Aktif Hari Ini', 'No Active Tours Today')}
                  </div>
                  <p className="text-[11px] text-[#7A818C] dark:text-slate-400">
                    {tr('Pastikan status Anda ONLINE agar Smart Matching Engine dapat menautkan tamu baru.', 'Keep your status ONLINE so the Smart Matching Engine can match new guests.')}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  if (activeTours[0]) setActiveBookingById(activeTours[0].id);
                  setActiveScreen('guide-start-tour');
                }}
                className="w-full py-2.5 bg-[#1F3A5F] hover:bg-[#162B46] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Play className="w-3.5 h-3.5 text-[#F5B97A] fill-[#F5B97A]" />
                <span>{tr('Mulai Tur Hari Ini', "Start Today's Tour")}</span>
              </button>

              {/* Tinjau Booking Masuk (Dipindahkan tepat di bawah Mulai Tur Hari Ini) */}
              <button
                type="button"
                onClick={() => {
                  if (pendingRequests[0]) setActiveBookingById(pendingRequests[0].id);
                  setActiveScreen('guide-booking-request');
                }}
                className="w-full py-2.5 bg-[#2F6B3A] hover:bg-[#25572e] text-white font-extrabold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{tr('Tinjau Booking Masuk', 'Review Incoming Bookings')}</span>
                {pendingRequests.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-[#C94A4A] text-white text-[9px] font-black rounded-full shrink-0 animate-pulse">
                    {pendingRequests.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => downloadGuideBookPdf()}
                className="w-full py-2 rounded-xl border border-[#1F3A5F]/20 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-800 text-[#1F3A5F] dark:text-[#F5B97A] font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8860B]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('Buku Panduan Pemandu (PDF)', 'Guide Handbook (PDF)')}</span>
              </button>

              <button
                type="button"
                onClick={() => { setCvSavedMsg(''); setCvModalOpen(true); }}
                className="w-full py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8860B]"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{tr('Buat / Buka CV Pemandu', 'Create / Open Guide CV')}</span>
              </button>
            </div>
          </div>

          {/* CARD 3: REPUTASI & PERFORMA SMART MATCH */}
          <div className="bg-white dark:bg-[#172B46] border border-slate-200/90 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-[#7A818C] dark:text-slate-400 mb-2">
                <span className="font-extrabold uppercase tracking-wider text-[11px] text-[#1F3A5F] dark:text-[#F5B97A]">
                  {tr('Performa Smart Match', 'Smart Match Performance')}
                </span>
                <span className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-[#E0A93A]">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>

              <div className="text-2xl sm:text-3xl font-black text-[#2B2B2B] dark:text-white">
                {responseRate}% {tr('Respon Cepat', 'Fast Response')}
              </div>
              <p className="text-[11px] text-[#7A818C] dark:text-slate-400 mt-0.5">
                {completedTours.length > 0 ? `${completedTours.length} ${tr('Tur Tuntas', 'Completed Tours')}` : tr('Belum ada riwayat tur', 'No tour history yet')} • Rating {avgRatingText} / 5.0
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-[#7A818C] dark:text-slate-400">
                  <span>{tr('Tingkat Kepuasan Tamu', 'Guest Satisfaction Rate')}</span>
                  <span className="text-[#1F3A5F] dark:text-[#F5B97A]">{avgRatingText} / 5.0</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#1F3A5F] to-[#3A7BD5] dark:from-[#F5B97A] dark:to-[#E0A93A] rounded-full transition-all duration-500"
                    style={{ width: `${satisfactionPct}%` }}
                  />
                </div>
              </div>

              <div className="p-2.5 bg-[#F5B97A]/15 dark:bg-slate-800/80 border border-[#F5B97A]/30 dark:border-slate-700 rounded-xl text-[11px] text-[#1F3A5F] dark:text-[#F5B97A] font-medium">
                ⭐ Terdaftar aktif untuk <strong>{selectedDests.length} Destinasi Wisata</strong> Purwakarta.
              </div>
            </div>
          </div>

        </div>

        {/* =========================================================================
            3. WORKSPACE TABS & CONTENT
            ========================================================================= */}
        <div className="space-y-5">
          
          {/* Tab Navigation Pill Bar */}
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('tours')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'tours'
                  ? 'bg-[#1F3A5F] !text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#7A818C] dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-4 h-4 text-[#F5B97A]" />
              <span>Tur & Reservasi ({activeTours.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-[#1F3A5F] !text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#7A818C] dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-[#F5B97A]" />
              <span>Pesan Wisatawan ({activeTours.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('destinations')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'destinations'
                  ? 'bg-[#1F3A5F] !text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#7A818C] dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Compass className="w-4 h-4 text-[#F5B97A]" />
              <span>Katalog Wisata Saya ({selectedDests.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('pricing')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'pricing'
                  ? 'bg-[#1F3A5F] !text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#7A818C] dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="w-4 h-4 text-[#F5B97A]" />
              <span>Tarif & Kapasitas</span>
            </button>

            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-[#1F3A5F] !text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#7A818C] dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Star className="w-4 h-4 text-[#E0A93A]" />
              <span>Ulasan Tamu ({completedTours.length})</span>
            </button>
          </div>

          {/* TAB 1: TUR & RESERVASI */}
          {activeTab === 'tours' && (
            <div className="space-y-6">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-[#0F172A] dark:text-white">
                    Tur Sedang Berjalan & Reservasi Terkonfirmasi
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Validasi kehadiran wisatawan via kode E-Tiket QR untuk klaim rilis dana escrow
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="px-4 py-2.5 bg-[#0F172A] dark:bg-slate-800 hover:bg-[#1E293B] text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#B8860B]" />
                  <span>Validasi Tiket QR</span>
                </button>
              </div>

              {/* Active Tours List */}
              {activeTours.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center space-y-3 shadow-sm">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-slate-800 text-[#B8860B] flex items-center justify-center mx-auto text-2xl">
                    🗺️
                  </div>
                  <h4 className="font-extrabold text-[#0F172A] dark:text-white text-base">
                    Belum Ada Tur Aktif Berjalan
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    Reservasi terkonfirmasi dari wisatawan akan otomatis tampil di sini dengan jaminan perlindungan dana Rekening Bersama Escrow ZHS.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeTours.map((tour) => (
                    <div
                      key={tour.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
                    >
                      {/* Top Meta */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-lg">
                            {tour.id}
                          </span>
                          <span className="text-sm font-black text-[#0F172A] dark:text-white">
                            {tour.title}
                          </span>
                        </div>

                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold self-start sm:self-auto ${
                          tour.status === 'in_tour'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                        }`}>
                          {tour.status === 'in_tour' ? '● Sedang Berlangsung' : '✓ Escrow Terkunci (Siap Jalan)'}
                        </span>
                      </div>

                      {/* Content Details Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="space-y-1">
                          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">WISATAWAN & PESERTA</span>
                          <strong className="text-slate-800 dark:text-white block text-sm">
                            {tour.touristName || 'Wisatawan'} ({tour.participants} Orang)
                          </strong>
                          <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                            Rasio ideal 1:10 terverifikasi
                          </span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">TITIK KUMPUL & TANGGAL</span>
                          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                            <span className="font-semibold">{tour.meetingPoint}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px]">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{tour.date}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">NILAI ESCROW TERKUNCI</span>
                          <div className="text-base font-black text-emerald-600 dark:text-emerald-400">
                            Rp {tour.totalAmount.toLocaleString('id-ID')}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                            Metode: {tour.paymentMethod}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openDirectChat(tour.id)}
                            className="px-3.5 py-2 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-900 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            <span>Chat Wisatawan</span>
                          </button>

                          <button
                            onClick={() => {
                              setQrInput(tour.checkInQrCode);
                              setQrModalOpen(true);
                            }}
                            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Validasi ({tour.checkInQrCode})</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setQrInput('');
                            setQrFeedback(null);
                            setQrModalOpen(true);
                          }}
                          className={`px-4 py-2 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                            tour.status === 'in_tour'
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-[#1F3A5F] hover:bg-[#162B46]'
                          }`}
                        >
                          <QrCode className="w-4 h-4 text-[#F5B97A]" />
                          <span>
                            {tour.status === 'in_tour'
                              ? 'Scan QR Check-Out & Selesaikan'
                              : 'Scan QR Check-In (Mulai Tur)'}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* INCOMING DEMAND LEADS FROM MATCHING ENGINE */}
              <div className="bg-gradient-to-r from-blue-50/70 to-indigo-50/70 dark:from-slate-900 dark:to-slate-800 border border-blue-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
                    <h4 className="text-sm font-black text-[#0F172A] dark:text-white">
                      Permintaan Booking Masuk (Matching Engine)
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300 px-2.5 py-0.5 rounded-full">
                    Konfirmasi Dalam 24 Jam
                  </span>
                </div>

                {pendingRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Belum ada permintaan tur baru yang menunggu konfirmasi saat ini.
                  </p>
                ) : (
                  pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="space-y-1 text-xs">
                        <strong className="text-sm text-[#0F172A] dark:text-white block font-black">
                          {req.participants} Peserta • {req.title}
                        </strong>
                        <p className="text-slate-600 dark:text-slate-400">
                          Tanggal: {req.date}{req.bundledUMKM ? ` • Bundling ${req.bundledUMKM.name}` : ''}
                        </p>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold block">
                          Dana Escrow Terkunci: Rp {req.totalAmount.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => { setActiveBookingById(req.id); setActiveScreen('guide-booking-request'); }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Tinjau Booking</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>
          )}

          {/* TAB 2: CHAT WISATAWAN */}
          {activeTab === 'chat' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
              <div>
                <h3 className="text-base font-black text-[#0F172A] dark:text-white">
                  Daftar Percakapan dengan Wisatawan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Komunikasi langsung terhubung dengan kode reservasi dan proteksi ZHS
                </p>
              </div>

              {activeTours.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada percakapan aktif. Chat akan otomatis tersedia saat ada booking terkonfirmasi.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeTours.map((tour) => (
                    <div
                      key={tour.id}
                      onClick={() => openDirectChat(tour.id)}
                      className="py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 px-3 rounded-2xl cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="relative shrink-0">
                          <img
                            src={tour.touristAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                            alt={tour.touristName || 'Wisatawan'}
                            className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                          />
                          <span className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 absolute bottom-0 right-0" />
                        </div>

                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <strong className="text-sm font-black text-[#0F172A] dark:text-white">
                              {tour.touristName || 'Wisatawan'}
                            </strong>
                            <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded">
                              {tour.id}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
                            Buka percakapan untuk melihat pesan terbaru
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {tour.title} • {tour.date}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="px-3.5 py-1.5 bg-[#0F172A] dark:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-1 shadow-xs">
                          <span>Buka Chat</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#B8860B]" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PILIHAN DESTINASI WISATA YANG DIPANDU */}
          {activeTab === 'destinations' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
              
              {/* Header & Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-[#B8860B] dark:text-amber-400 border border-amber-500/20 text-xs font-bold mb-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Jangkauan Wilayah: {coverageArea}</span>
                  </div>
                  <h3 className="text-lg font-black text-[#0F172A] dark:text-white">
                    Pilih Wisata yang Siap Anda Pandu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sistem Smart Matching Engine hanya menautkan pesanan untuk destinasi yang Anda aktifkan di bawah ini.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectAllDestinations}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Pilih Semua
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAllDestinations}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Batal Semua
                  </button>
                </div>
              </div>

              {/* Save Success Notice */}
              {destSavedSuccess && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-300 font-bold animate-in fade-in shadow-xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    Perubahan berhasil disimpan! Anda terdaftar sebagai pemandu aktif untuk {selectedDests.length} destinasi wisata ini di sistem ZHS.
                  </span>
                </div>
              )}

              {/* Destinations Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {AVAILABLE_DESTINATIONS.map((dest) => {
                  const isSelected = selectedDests.includes(dest.id);

                  return (
                    <div
                      key={dest.id}
                      onClick={() => handleToggleDestination(dest.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex gap-3.5 items-start ${
                        isSelected
                          ? 'bg-amber-500/10 dark:bg-slate-800/90 border-[#B8860B] shadow-xs ring-1 ring-[#B8860B]/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 opacity-70'
                      }`}
                    >
                      <div className="pt-0.5 shrink-0">
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-[#B8860B]" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-300 dark:text-slate-600" />
                        )}
                      </div>

                      <img
                        src={dest.image}
                        alt={dest.title}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {dest.category}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isSelected ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}>
                            {isSelected ? '✓ Aktif Dipandu' : 'Non-Aktif'}
                          </span>
                        </div>

                        <h4 className="font-black text-sm text-[#0F172A] dark:text-white leading-snug line-clamp-1">
                          {dest.title}
                        </h4>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#B8860B] shrink-0" />
                          <span>{dest.location}</span>
                        </p>

                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="text-[#B8860B]">
                            Tarif: Rp {dest.unitPrice.toLocaleString('id-ID')} / orang
                          </span>
                          {(() => {
                            const dStat = localGuide?.destinationStats?.[dest.id];
                            return (
                              <span className="text-slate-600 dark:text-slate-300 font-semibold">
                                ★ {dStat && dStat.rating > 0 ? dStat.rating.toFixed(1) : '0.0'} ({dStat?.completedTours ?? 0} tur)
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Total Terpilih: <strong className="text-[#0F172A] dark:text-white text-sm">{selectedDests.length}</strong> dari {AVAILABLE_DESTINATIONS.length} Destinasi
                </div>

                <button
                  type="button"
                  onClick={handleSaveDestinations}
                  className="w-full sm:w-auto px-6 py-3 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Perubahan Destinasi</span>
                </button>
              </div>

            </div>
          )}

          {/* TAB 4: PENGATURAN TARIF & SUPPLY */}
          {activeTab === 'pricing' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 max-w-2xl mx-auto shadow-sm">
              <div>
                <h3 className="text-base font-black text-[#0F172A] dark:text-white">
                  Pengaturan Tarif & Kapasitas Pemandu
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Konfigurasi ini disinkronkan ke Smart Matching Engine ZHS untuk mempertemukan Anda dengan pesanan yang sesuai
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 uppercase tracking-wider text-[11px]">
                    Tarif Harian Pemandu (Rp)
                  </label>
                  <input
                    type="number"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-bold text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 uppercase tracking-wider text-[11px]">
                    Area Jangkauan Wilayah Operasional
                  </label>
                  <input
                    type="text"
                    value={coverageArea}
                    onChange={(e) => setCoverageArea(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 uppercase tracking-wider text-[11px]">
                    Rasio Ideal Peserta Per Trip (Standar BNSP ZHS: 1:10)
                  </label>
                  <input
                    type="number"
                    value={maxPax}
                    onChange={(e) => setMaxPax(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-bold text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Jika pemesanan melebihi batas peserta di atas, sistem akan merekomendasikan penambahan 1 co-guide pendamping.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void updateGuidePricingSettings(dailyRate, coverageArea, maxPax);
                    setPricingSaved(true);
                    setTimeout(() => setPricingSaved(false), 3000);
                  }}
                  className="w-full py-3.5 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer active:scale-98"
                >
                  Simpan & Sinkronkan Pengaturan
                </button>
                {pricingSaved && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700 text-center">
                    ✓ Tarif dan jangkauan wilayah berhasil disinkronkan ke daftar pemandu wisatawan!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: ULASAN & REPUTASI WISATAWAN */}
          {activeTab === 'reviews' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-sm">
              <div>
                <h3 className="text-base font-black text-[#0F172A] dark:text-white">
                  Ulasan & Penilaian dari Wisatawan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ulasan resmi yang diverifikasi pasca-kunjungan selesai dan dana escrow berhasil dirilis
                </p>
              </div>

              {completedTours.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada ulasan dari wisatawan. Ulasan akan muncul setelah tur diselesaikan.
                </div>
              ) : (
                <div className="space-y-3">
                  {completedTours.map((t) => (
                    <div key={t.id} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-sm font-black text-[#0F172A] dark:text-white">{t.title}</strong>
                        <div className="flex items-center gap-1 text-amber-400 font-bold text-xs">
                          <Star className="w-4 h-4 fill-amber-400" />
                          <span>{t.reviewRating || 5} / 5</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                        "{t.reviewComment || 'Tur selesai dengan baik.'}"
                      </p>
                      <span className="text-[10px] text-slate-400 block">
                        Diselesaikan pada: {t.completedAt || '-'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

      </main>

      {/* =========================================================================
          5. MODAL: VALIDATOR E-TIKET QR WISATAWAN
          ========================================================================= */}
      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-black text-base text-[#0F172A] dark:text-white flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[#B8860B]" />
                <span>Validator E-Tiket QR Wisatawan</span>
              </h3>
              <button
                type="button"
                onClick={() => { setQrModalOpen(false); setQrFeedback(null); }}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Pindai QR dinamis E-Tiket wisatawan dengan kamera untuk <strong>Check-In (Mulai Tur → Sedang Berjalan)</strong> atau pindai lagi saat berakhir untuk <strong>Check-Out (Telah Selesai &amp; Rilis Escrow)</strong>.
            </p>

            <QrScannerBox
              onScan={(decoded) => {
                setQrInput(decoded);
                void processQrCode(decoded);
              }}
              manualValue={qrInput}
              onManualChange={setQrInput}
              onManualSubmit={handleValidateQr}
              submitLabel="Validasi QR"
            />

            {qrFeedback && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                qrFeedback.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800'
              }`}>
                {qrFeedback.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{qrFeedback.message}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL PENARIKAN DANA KE REKENING */}
      {withdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <form onSubmit={handleSubmitWithdraw} className="bg-white dark:bg-[#172B46] border border-slate-200 dark:border-white/10 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-[#1F3A5F] dark:text-white">Tarik Saldo ke Rekening</h3>
              <button type="button" onClick={() => setWithdrawModalOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex justify-between">
              <span>Saldo Tersedia</span>
              <strong>Rp {guideWithdrawableBalance.toLocaleString('id-ID')}</strong>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Bank / E-Wallet</label>
                <input type="text" value={withdrawBank} onChange={(e) => setWithdrawBank(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" placeholder="Contoh: BCA / Mandiri / BRI" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Nomor Rekening</label>
                <input type="text" value={withdrawAcc} onChange={(e) => setWithdrawAcc(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" placeholder="Masukkan nomor rekening" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Nama Pemilik Rekening</label>
                <input type="text" value={withdrawHolder} onChange={(e) => setWithdrawHolder(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Nominal Penarikan (Rp)</label>
                <input type="number" min={1} max={guideWithdrawableBalance} value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
            </div>
            {withdrawError && <p className="text-xs font-semibold text-red-600">{withdrawError}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setWithdrawModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600">Batal</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#2F6B3A] hover:bg-[#25572e] text-white text-xs font-bold">Ajukan Penarikan</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PEMBUAT CV PEMANDU */}
      {cvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <form onSubmit={handleSaveCv} className="bg-white dark:bg-[#172B46] border border-slate-200 dark:border-white/10 rounded-3xl p-6 max-w-lg w-full space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-[#1F3A5F] dark:text-white">Pembuat CV Pemandu Resmi</h3>
              <button type="button" onClick={() => setCvModalOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Nama Lengkap</label>
                <input type="text" value={cvForm.fullName} onChange={(e) => setCvForm({ ...cvForm, fullName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Wilayah Layanan</label>
                <input type="text" value={cvForm.location} onChange={(e) => setCvForm({ ...cvForm, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Spesialisasi</label>
                <input type="text" value={cvForm.specialties} onChange={(e) => setCvForm({ ...cvForm, specialties: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Bahasa yang Dikuasai</label>
                <input type="text" value={cvForm.languages} onChange={(e) => setCvForm({ ...cvForm, languages: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Sertifikasi</label>
                <input type="text" value={cvForm.certifications} onChange={(e) => setCvForm({ ...cvForm, certifications: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Ringkasan Pengalaman</label>
                <textarea rows={3} value={cvForm.experience} onChange={(e) => setCvForm({ ...cvForm, experience: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900" />
              </div>
            </div>
            {cvSavedMsg && <p className="text-xs font-semibold text-emerald-700">{cvSavedMsg}</p>}
            <div className="flex gap-2 pt-1">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#1F3A5F] hover:bg-[#162B46] text-white text-xs font-bold">Simpan CV</button>
              <button type="button" onClick={handleDownloadCv} className="flex-1 py-2.5 rounded-xl bg-[#B8860B] hover:bg-[#996F08] text-white text-xs font-bold flex items-center justify-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Unduh / Buka CV
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
