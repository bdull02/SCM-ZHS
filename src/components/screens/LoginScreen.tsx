import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useLanguage } from '../../lib/i18n';
import { downloadGuideBookPdf } from '../../lib/guideBook';
import { LogoZH } from '../LogoZH';
import { 
  AlertTriangle, ArrowLeft, CheckCircle2, ShieldCheck, 
  Info, Download, Compass, User, Sparkles, MapPin, Star
} from 'lucide-react';
import { signInWithProvider, sendPasswordReset } from '../../services/authService';

export const LoginScreen: React.FC = () => {
  const { signIn, setActiveScreen, redirectAfterLogin } = useAppStore();
  const { tr } = useLanguage();
  const [roleTab, setRoleTab] = useState<'Wisatawan' | 'Pemandu'>('Wisatawan');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem('zhs_remember_me') !== 'false';
  });
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleRoleChange = (role: 'Wisatawan' | 'Pemandu') => {
    setRoleTab(role);
    setHasError(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasError(false);
    setLoading(true);
    try {
      await signIn(username.trim(), password, rememberMe);
    } catch (err: any) {
      setErrorMsg(err?.message === 'Invalid login credentials' ? 'Email atau password tidak valid. Silakan coba lagi.' : err?.message ?? 'Gagal masuk.');
      setHasError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async () => {
    try {
      await signInWithProvider('google');
    } catch (err: any) {
      setErrorMsg(err?.message ?? 'Login dengan Google gagal.');
      setHasError(true);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendPasswordReset(username.trim());
      setResetSent(true);
    } catch (err: any) {
      setErrorMsg(err?.message ?? 'Gagal mengirim email reset.');
      setHasError(true);
    }
  };

  const handleDownloadGuideBook = () => {
    downloadGuideBookPdf();
  };

  return (
    <div className="min-h-screen w-full bg-[#FFFFF0] text-[#0F172A] flex items-center justify-center p-3 sm:p-6 lg:p-10 selection:bg-[#B8860B] selection:text-white">
      
      {/* DESKTOP SPLIT CONTAINER (Full Responsive 2-Column Card) */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:min-h-[640px]">
        
        {/* LEFT COLUMN: BRAND SHOWCASE & ATMOSPHERIC RESORTLUX ARTWORK (Desktop only, hidden on mobile) */}
        <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F172A] text-white p-8 sm:p-10 flex-col justify-between overflow-hidden">
          
          {/* Background image & gradient overlay */}
          <img
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80"
            alt="Pemandangan Hidden Spot Nusantara"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/70 to-[#0F172A]/40" />

          {/* Top Branding */}
          <div className="relative z-10">
            <button
              onClick={() => setActiveScreen('welcome')}
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition-colors py-1 px-3 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 mb-6"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </button>

            <div className="flex items-center gap-3">
              <LogoZH size={48} withContainer={true} />
              <div>
                <h2 className="text-xl font-black tracking-tight text-white leading-tight">
                  ZAMZAM HIDDEN SPOT
                </h2>
                <p className="text-xs text-[#B8860B] font-bold tracking-wide">
                  #Guided by Knowledge & Insight
                </p>
              </div>
            </div>
          </div>

          {/* Middle Value Proposition */}
          <div className="relative z-10 my-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#B8860B]/20 border border-[#B8860B]/40 text-[#FFFFF0] text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#B8860B]" />
              <span>Ekosistem Wisata Bergaransi</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Akses Eksklusif Tur Nusantara & Mitra Pemandu
            </h3>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Jelajahi spot tersembunyi berlisensi dengan perlindungan dana penuh pada sistem Escrow ZHS hingga tur Anda selesai di lokasi.
            </p>

            {/* Feature Bullets */}
            <div className="pt-2 space-y-2.5 text-xs text-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Dana aman terjaga di rekening penampung bersama</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Pemandu resmi berlisensi BNSP & paham sejarah lokal</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Bundling kuliner khas dan transportasi terintegrasi</span>
              </div>
            </div>
          </div>

          {/* Bottom Card / Badge */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1 font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#B8860B]" />
              <span>Proteksi Escrow 100%</span>
            </span>
            <span className="flex items-center gap-1 font-semibold text-amber-400">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Rating 4.9/5</span>
            </span>
          </div>

        </div>

        {/* RIGHT COLUMN: LOGIN FORM (Clean, Spacious Desktop Layout) */}
        <div className="lg:col-span-7 p-4 sm:p-8 lg:p-12 flex flex-col justify-between bg-white">
          
          {/* Header on Form Side */}
          <div>
            {/* Mobile Back Button */}
            <button
              onClick={() => setActiveScreen('welcome')}
              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0F172A] mb-4"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali</span>
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
                  Selamat Datang
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Masuk ke akun Anda untuk melanjutkan penelusuran atau operasional tur
                </p>
              </div>
            </div>

            {/* Redirect Notice if user was gated from viewing tour detail */}
            {redirectAfterLogin && (
              <div className="mt-4 p-3.5 bg-amber-50/90 border border-[#B8860B]/40 rounded-2xl flex items-start gap-2.5 text-xs text-amber-950 shadow-2xs animate-in fade-in">
                <Info className="w-4 h-4 text-[#B8860B] shrink-0 mt-0.5" />
                <div className="leading-snug">
                  <strong className="block font-bold">Wajib Masuk (Login) Terlebih Dahulu</strong>
                  <span>
                    {redirectAfterLogin === 'detail-tour'
                      ? 'Silakan masuk untuk menelusuri detail lengkap rute, fasilitas, dan jadwal paket wisata ini.'
                      : 'Silakan masuk ke akun Anda untuk menyelesaikan pemesanan tur.'}
                  </span>
                </div>
              </div>
            )}

            {/* Role Tab Selector (Wisatawan vs Pemandu) */}
            <div className="mt-6 bg-slate-50 border border-slate-200 rounded-2xl p-1.5 flex gap-1.5 shadow-2xs">
              <button
                type="button"
                id="tab-role-wisatawan"
                onClick={() => handleRoleChange('Wisatawan')}
                className={`flex-1 py-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  roleTab === 'Wisatawan'
                    ? 'bg-[#0F172A] text-white shadow-md'
                    : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-200/70'
                }`}
              >
                <div className={`p-1 rounded-md ${roleTab === 'Wisatawan' ? 'bg-white/20' : 'bg-slate-200 text-slate-700'}`}>
                  <User className="w-4 h-4" />
                </div>
                <span>Wisatawan</span>
              </button>

              <button
                type="button"
                id="tab-role-pemandu"
                onClick={() => handleRoleChange('Pemandu')}
                className={`flex-1 py-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  roleTab === 'Pemandu'
                    ? 'bg-[#0F172A] text-white shadow-md'
                    : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-200/70'
                }`}
              >
                <div className={`p-1 rounded-md ${roleTab === 'Pemandu' ? 'bg-[#B8860B] text-white' : 'bg-slate-200 text-slate-700'}`}>
                  <Compass className="w-4 h-4" />
                </div>
                <span>Pemandu (Guide)</span>
              </button>
            </div>

            {/* Role helper status banner */}
            <div className="mt-3">
              {roleTab === 'Pemandu' ? (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#B8860B] shrink-0" />
                      <span className="font-semibold">Portal Mitra Pemandu Resmi BNSP</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadGuideBook}
                      className="text-xs font-extrabold text-[#B8860B] hover:text-[#996F08] hover:underline flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                    >
                      <span>Baca di sini untuk panduan pemandu →</span>
                    </button>
                  </div>

                  {/* Quick Fill Dummy Guide Credentials Chip */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-[#0F172A] block">Akun Demo Pemandu Siap Pakai:</span>
                      <span className="text-slate-500 font-mono text-[11px]">Email: pemandu@zamzam.id • Sandi: 12345678</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUsername('pemandu@zamzam.id');
                        setPassword('12345678');
                      }}
                      className="px-3 py-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] font-bold rounded-xl shadow-2xs self-start sm:self-auto transition-all"
                    >
                      Gunakan Akun Ini
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 pl-1">
                    Akses akun wisatawan untuk reservasi tur cagar budaya dan garansi rekening bersama Escrow.
                  </p>
                  {/* Quick Fill Dummy Tourist Credentials Chip */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-[#0F172A] block">Akun Demo Wisatawan:</span>
                      <span className="text-slate-500 font-mono text-[11px]">Email: wisatawan@zamzam.id • Sandi: 12345678</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUsername('wisatawan@zamzam.id');
                        setPassword('12345678');
                      }}
                      className="px-3 py-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] font-bold rounded-xl shadow-2xs self-start sm:self-auto transition-all"
                    >
                      Gunakan Akun Ini
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Form Area */}
          <div className="my-6">
            {isResetMode ? (
              /* RESET PASSWORD FORM */
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <p className="text-xs sm:text-sm text-slate-600">
                  Masukkan email terdaftar Anda untuk menerima tautan pemulihan kata sandi.
                </p>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    EMAIL TERDAFTAR
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#B8860B] focus:ring-1 focus:ring-[#B8860B] transition-colors"
                  />
                </div>

                {resetSent && (
                  <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instruksi reset kata sandi telah dikirim ke email Anda.</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md active:scale-98 transition-all"
                >
                  KIRIM INSTRUKSI RESET
                </button>

                <button
                  type="button"
                  onClick={() => { setIsResetMode(false); setResetSent(false); }}
                  className="w-full text-center text-xs text-slate-600 hover:text-slate-900 underline mt-2 block"
                >
                  Kembali ke formulir login
                </button>
              </form>
            ) : (
              /* MAIN LOGIN FORM */
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    EMAIL
                  </label>
                  <input
                    type="email"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#B8860B] focus:ring-1 focus:ring-[#B8860B] transition-colors"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      PASSWORD
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsResetMode(true)}
                      className="text-xs text-[#B8860B] hover:text-[#996F08] hover:underline font-semibold"
                    >
                      Lupa password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#B8860B] focus:ring-1 focus:ring-[#B8860B] transition-colors"
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      id="checkbox-remember-me"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-[#B8860B] focus:ring-[#B8860B] accent-[#B8860B] cursor-pointer"
                    />
                    <span>{tr('Ingat saya (tetap masuk saat refresh)', 'Remember me (stay signed in on refresh)')}</span>
                  </label>
                </div>

                {hasError && (
                  <div className="p-3 bg-red-50 border border-red-300 rounded-xl flex items-center gap-2 text-xs text-red-800 animate-in fade-in">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{errorMsg || 'Kredensial atau kata sandi tidak valid. Silakan coba lagi.'}</span>
                  </div>
                )}

                <button
                  type="submit"
                  id="btn-submit-login"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md active:scale-98 transition-all"
                >
                  {loading ? 'MEMPROSES…' : `MASUK SEBAGAI ${roleTab.toUpperCase()}`}
                </button>
              </form>
            )}

            {/* Google OAuth Option (for tourists) */}
            {roleTab === 'Wisatawan' && !isResetMode && (
              <div className="mt-5">
                <div className="relative flex items-center justify-center mb-3">
                  <div className="border-t border-slate-200 w-full" />
                  <span className="bg-white px-3 text-[11px] text-slate-400 uppercase tracking-wider absolute">
                    ATAU MASUK DENGAN
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleOAuth()}
                  className="w-full py-2.5 px-3 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl flex items-center justify-center gap-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all"
                >
                  <span className="font-bold text-red-500 text-sm">G</span>
                  <span>Google</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom Footer & Register Link */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              Belum punya akun?{' '}
              <button
                type="button"
                onClick={() => setActiveScreen('register')}
                className="font-bold text-[#0F172A] hover:text-[#B8860B] underline ml-1"
              >
                Daftar Akun Baru
              </button>
            </p>

            <button
              type="button"
              onClick={() => setActiveScreen('guide-register')}
              className="text-xs font-bold text-[#B8860B] hover:underline"
            >
              Daftar Jadi Mitra Pemandu →
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};