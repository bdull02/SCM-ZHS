import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { downloadGuideBookPdf } from '../../lib/guideBook';
import { signUp, verifySignUpOtp, resendSignUpOtp } from '../../services/authService';
import { LogoZH } from '../LogoZH';
import {
  ShieldCheck, ArrowRight, ArrowLeft, Delete, CheckCircle2,
  User, Mail, Phone, MapPin, Globe, Calendar, Heart, Users,
  Sparkles, Star, Download, Compass
} from 'lucide-react';

type FormStep = 'role-select' | 'step1' | 'step2' | 'otp' | 'success';

const TRAVEL_PREFS = ['Alam', 'Budaya', 'Petualangan', 'Kuliner'];
const LANGUAGES = ['Indonesia', 'Inggris', 'Mandarin', 'Arab', 'Sunda', 'Jawa'];

export const RegisterScreen: React.FC = () => {
  const { hydrateUser, setActiveScreen, currentUser, redirectAfterLogin, setRedirectAfterLogin } = useAppStore();
  const fromGuideGate = redirectAfterLogin === 'guide-register';
  const [roleTab, setRoleTab] = useState<'Wisatawan' | 'Pemandu'>(fromGuideGate ? 'Pemandu' : 'Wisatawan');
  const [step, setStep] = useState<FormStep>(fromGuideGate ? 'step1' : 'role-select');

  // Step 1 fields
  const [name, setName] = useState('');
  const [gender, setGender] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [address, setAddress] = useState('');
  const [nationality, setNationality] = useState('');
  const [city, setCity] = useState('');

  // Step 2 fields
  const [selectedLangs, setSelectedLangs] = useState<string[]>([]);
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([]);
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // OTP (8 digit sesuai kode verifikasi email Supabase)
  const OTP_LENGTH = 8;
  const [otp, setOtp] = useState<string[]>(() => Array(OTP_LENGTH).fill(''));
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [resendMsg, setResendMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (step === 'otp' && secondsLeft > 0) {
      const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [step, secondsLeft]);

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const validateEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const validatePhone = (v: string) => /^(08|\+62)[0-9]{8,12}$/.test(v.replace(/\s/g, ''));

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Nama lengkap wajib diisi';
    if (!gender) errs.gender = 'Jenis kelamin wajib dipilih';
    if (!birthDate) errs.birthDate = 'Tanggal lahir wajib diisi';
    if (!phone) errs.phone = 'Nomor HP wajib diisi';
    else if (!validatePhone(phone)) errs.phone = 'Format nomor HP tidak valid (contoh: 081234567890)';
    if (!email) errs.email = 'Email wajib diisi';
    else if (!validateEmail(email)) errs.email = 'Format email tidak valid';
    if (password.length < 8) errs.password = 'Password minimal 8 karakter';
    if (!address.trim()) errs.address = 'Alamat wajib diisi';
    if (!nationality) errs.nationality = 'Kewarganegaraan wajib dipilih';
    if (!city.trim()) errs.city = 'Kota domisili wajib diisi';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateStep1()) {
      if (roleTab === 'Pemandu') {
        void handleDirectGuideSignUp();
      } else {
        setStep('step2');
      }
    }
  };

  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    if (selectedLangs.length === 0) errs.langs = 'Pilih minimal satu bahasa';
    if (selectedPrefs.length === 0) errs.prefs = 'Pilih minimal satu preferensi wisata';
    if (!emergencyName.trim()) errs.emergencyName = 'Nama kontak darurat wajib diisi';
    if (!emergencyPhone.trim()) errs.emergencyPhone = 'Nomor HP kontak darurat wajib diisi';
    else if (!validatePhone(emergencyPhone)) errs.emergencyPhone = 'Format nomor HP darurat tidak valid';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleDirectGuideSignUp = async () => {
    setSubmitting(true);
    try {
      const { needsOtp } = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        gender,
        birthDate,
        role: 'pemandu',
        address: address.trim(),
        nationality,
        city: city.trim()
      });
      if (!needsOtp) { setActiveScreen('guide-register'); return; }
      setResendMsg(null);
      setStep('otp');
      setSecondsLeft(300);
    } catch (err: any) {
      setErrors({ email: err?.message ?? 'Pendaftaran gagal.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;
    setSubmitting(true);
    try {
      const { needsOtp } = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        gender,
        birthDate,
        role: 'wisatawan',
        address: address.trim(),
        nationality,
        city: city.trim(),
        languages: selectedLangs,
        travelPreferences: selectedPrefs,
        emergencyContact: {
          name: emergencyName.trim(),
          phone: emergencyPhone.trim()
        }
      });
      if (!needsOtp) { setStep('success'); return; }
      setResendMsg(null);
      setStep('otp');
      setSecondsLeft(300);
    } catch (err: any) {
      setErrors({ email: err?.message ?? 'Pendaftaran gagal.' });
    } finally {
      setSubmitting(false);
    }
  };

  const verifyCode = async (token: string) => {
    setOtpError('');
    try {
      await verifySignUpOtp(email.trim(), token);
      if (roleTab === 'Pemandu') {
        setActiveScreen('guide-register');
      } else {
        setStep('success');
      }
    } catch (err: any) {
      setOtpError(err?.message ?? 'Kode OTP tidak valid atau sudah kadaluarsa.');
    }
  };

  const handleKeypadPress = (val: string) => {
    if (val === 'backspace') {
      const next = [...otp];
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i]) {
          next[i] = '';
          break;
        }
      }
      setOtp(next);
      return;
    }
    const firstEmpty = otp.findIndex((d) => d === '');
    if (firstEmpty !== -1) {
      const next = [...otp];
      next[firstEmpty] = val;
      setOtp(next);
      if (firstEmpty === next.length - 1) {
        void verifyCode(next.join(''));
      }
    }
  };

  const handleOtpInputChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, OTP_LENGTH);
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => digits[i] ?? '');
    setOtp(next);
    if (digits.length === OTP_LENGTH) {
      void verifyCode(digits);
    }
  };

  const toggleLang = (lang: string) =>
    setSelectedLangs((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );

  const togglePref = (pref: string) =>
    setSelectedPrefs((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );

  const inputCls = (field: string) =>
    `w-full px-3.5 py-2.5 bg-white border rounded-xl text-xs text-[#0F172A] focus:outline-none transition-colors ${
      errors[field] ? 'border-red-400 focus:border-red-500' : 'border-slate-300 focus:border-[#B8860B] focus:ring-1 focus:ring-[#B8860B]'
    }`;

  return (
    <div className="min-h-screen w-full bg-[#FFFFF0] text-[#0F172A] flex items-center justify-center p-3 sm:p-6 lg:p-10 selection:bg-[#B8860B] selection:text-white">
      
      {/* DESKTOP SPLIT CONTAINER (2-Column Full Responsive Card) */}
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:min-h-[640px]">
        
        {/* LEFT COLUMN: BRAND & VALUE PROPOSITION (Desktop only, hidden on mobile) */}
        <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F172A] text-white p-8 sm:p-10 flex-col justify-between overflow-hidden">
          
          <img
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80"
            alt="Pemandangan Hidden Spot Nusantara"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-30 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/70 to-[#0F172A]/40" />

          {/* Top Brand Info */}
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
              <span>Registrasi Resmi & Terverifikasi</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {roleTab === 'Pemandu' ? 'Bergabung Menjadi Mitra Pemandu Berlisensi' : 'Mulai Petualangan Autentik ke Spot Tersembunyi'}
            </h3>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {roleTab === 'Pemandu'
                ? 'Dapatkan akses ke ekosistem reservasi resmi ZHS dengan jaminan pencairan pendapatan transparan melalui sistem Escrow terpercaya.'
                : 'Temukan cagar budaya eksklusif dan keindahan alam nusantara yang dipandu langsung oleh ahli bersertifikat BNSP.'}
            </p>

            <div className="pt-2 space-y-2.5 text-xs text-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Dana aman terlindungi di rekening bersama Escrow 100%</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Standar pendampingan profesional rasio 1 : 10 orang</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Koneksi langsung ke jaringan kuliner UMKM lokal</span>
              </div>
            </div>
          </div>

          {/* Bottom Trust Indicators */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1 font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#B8860B]" />
              <span>Verifikasi Resmi ZHS</span>
            </span>
            <span className="flex items-center gap-1 font-semibold text-amber-400">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Rating 4.9/5</span>
            </span>
          </div>

        </div>

        {/* RIGHT COLUMN: REGISTRATION FLOW FORM (DESKTOP OPTIMIZED) */}
        <div className="lg:col-span-7 p-4 sm:p-8 lg:p-12 flex flex-col justify-between bg-white overflow-y-auto max-h-[85vh] lg:max-h-none">
          
          {/* ─── ROLE SELECT ─── */}
          {step === 'role-select' && (
            <div className="flex flex-col flex-1 justify-between">
              <div>
                <button
                  onClick={() => setActiveScreen('welcome')}
                  className="lg:hidden inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0F172A] mb-4"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>

                <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
                  Pilih Jenis Akun
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Pilih peran Anda untuk memulai pendaftaran di platform Zamzam Hidden Spot
                </p>

                <div className="space-y-4 pt-6">
                  {/* Option 1: Wisatawan */}
                  <button
                    onClick={() => { setRoleTab('Wisatawan'); setStep('step1'); }}
                    className="w-full p-5 bg-white border-2 border-slate-200 hover:border-[#B8860B] rounded-2xl flex items-center gap-4 text-left transition-all group shadow-2xs"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-[#FFFFF0] text-[#B8860B] border border-[#B8860B]/30 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                      <User className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-[#0F172A] group-hover:text-[#B8860B] transition-colors">
                        Wisatawan (Traveler)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        Temukan spot tersembunyi, reservasi tur cagar budaya, dan nikmati garansi perlindungan dana Escrow.
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-slate-300 ml-auto group-hover:text-[#B8860B] group-hover:translate-x-1 transition-all shrink-0" />
                  </button>

                  {/* Option 2: Pemandu */}
                  <button
                    onClick={() => {
                      setRoleTab('Pemandu');
                      if (currentUser) {
                        setActiveScreen('guide-register');
                      } else {
                        setRedirectAfterLogin('guide-register');
                        setStep('step1');
                      }
                    }}
                    className="w-full p-5 bg-white border-2 border-slate-200 hover:border-[#B8860B] rounded-2xl flex items-center gap-4 text-left transition-all group shadow-2xs"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-[#0F172A] text-[#B8860B] border border-slate-700 flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                      <Compass className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base text-[#0F172A] group-hover:text-[#B8860B] transition-colors">
                          Pemandu Wisata (Tour Guide)
                        </h3>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                          BNSP
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        Daftarkan diri sebagai mitra resmi berlisensi, kelola jadwal tur, dan dapatkan kepastian pencairan saldo.
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-slate-300 ml-auto group-hover:text-[#B8860B] group-hover:translate-x-1 transition-all shrink-0" />
                  </button>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mt-6">
                <p>
                  Sudah memiliki akun?{' '}
                  <button
                    type="button"
                    onClick={() => setActiveScreen('login')}
                    className="font-bold text-[#0F172A] hover:text-[#B8860B] underline ml-1"
                  >
                    Masuk ke Akun
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* ─── STEP 1: DATA DIRI ─── */}
          {step === 'step1' && (
            <div className="flex flex-col flex-1">
              
              {/* Header Navigation */}
              <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setStep('role-select')}
                    className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <div className="w-6 h-1.5 rounded-full bg-[#B8860B]" />
                        <div className="w-6 h-1.5 rounded-full bg-slate-200" />
                      </div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Langkah 1 dari 2</span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-[#0F172A] mt-0.5">
                      {roleTab === 'Pemandu' ? 'Buat Akun Pemandu' : 'Data Diri Wisatawan'}
                    </h2>
                  </div>
                </div>

                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-[#0F172A]">
                  Peran: {roleTab}
                </span>
              </div>

              {roleTab === 'Pemandu' && (
                <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#B8860B] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      Buat akun ZHS Anda terlebih dahulu untuk melengkapi data sertifikasi pemandu.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadGuideBookPdf()}
                    className="text-xs font-extrabold text-[#B8860B] hover:text-[#996F08] hover:underline flex items-center gap-1 shrink-0 self-start sm:self-auto"
                  >
                    <span>Baca di sini untuk panduan pemandu →</span>
                  </button>
                </div>
              )}

              {/* Form Grid (Optimized for 2-column input on wide screens) */}
              <form onSubmit={handleStep1Next} className="space-y-4 flex-1">
                
                {/* Full name */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nama Lengkap <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: '' })); }}
                      placeholder="Masukkan nama lengkap sesuai KTP"
                      className={`${inputCls('name')} pl-10`}
                    />
                  </div>
                  {errors.name && <p className="text-[10px] text-red-500 mt-1">{errors.name}</p>}
                </div>

                {/* Gender & BirthDate */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Jenis Kelamin <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      {['Laki-laki', 'Perempuan'].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => { setGender(g); setErrors((p) => ({ ...p, gender: '' })); }}
                          className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                            gender === g
                              ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                              : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {g === 'Laki-laki' ? '♂ Laki-laki' : '♀ Perempuan'}
                        </button>
                      ))}
                    </div>
                    {errors.gender && <p className="text-[10px] text-red-500 mt-1">{errors.gender}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Tanggal Lahir <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="date"
                        value={birthDate}
                        onChange={(e) => { setBirthDate(e.target.value); setErrors((p) => ({ ...p, birthDate: '' })); }}
                        className={`${inputCls('birthDate')} pl-10`}
                      />
                    </div>
                    {errors.birthDate && <p className="text-[10px] text-red-500 mt-1">{errors.birthDate}</p>}
                  </div>
                </div>

                {/* Phone & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Nomor HP <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => { setPhone(e.target.value); setErrors((p) => ({ ...p, phone: '' })); }}
                        placeholder="081234567890"
                        className={`${inputCls('phone')} pl-10`}
                      />
                    </div>
                    {errors.phone && <p className="text-[10px] text-red-500 mt-1">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: '' })); }}
                        placeholder="nama@email.com"
                        className={`${inputCls('email')} pl-10`}
                      />
                    </div>
                    {errors.email && <p className="text-[10px] text-red-500 mt-1">{errors.email}</p>}
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: '' })); }}
                    placeholder="Minimal 8 karakter"
                    className={inputCls('password')}
                  />
                  {errors.password && <p className="text-[10px] text-red-500 mt-1">{errors.password}</p>}
                </div>

                {/* Address */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      Alamat Lengkap <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (!navigator.geolocation) {
                          setErrors((p) => ({ ...p, address: 'Browser tidak mendukung deteksi lokasi GPS.' }));
                          return;
                        }
                        navigator.geolocation.getCurrentPosition(
                          async (pos) => {
                            const { latitude, longitude } = pos.coords;
                            try {
                              const res = await fetch(
                                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                              );
                              const data = await res.json();
                              if (data?.display_name) setAddress(data.display_name);
                              const detectedCity = data?.address?.city || data?.address?.town || data?.address?.county || data?.address?.state;
                              if (detectedCity) setCity(detectedCity);
                              setErrors((p) => ({ ...p, address: '', city: '' }));
                            } catch {
                              setAddress(`Koordinat GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
                            }
                          },
                          () => {
                            setErrors((p) => ({ ...p, address: 'Izin lokasi ditolak. Silakan ketik alamat secara manual.' }));
                          }
                        );
                      }}
                      className="text-[11px] font-bold text-[#B8860B] hover:underline flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Pakai Lokasi GPS</span>
                    </button>
                  </div>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-[#B8860B]" />
                    <textarea
                      rows={2}
                      value={address}
                      onChange={(e) => { setAddress(e.target.value); setErrors((p) => ({ ...p, address: '' })); }}
                      placeholder="Jl. Contoh No. 1, RT/RW, Kelurahan, Kecamatan"
                      className={`${inputCls('address')} pl-10 resize-none`}
                    />
                  </div>
                  {errors.address && <p className="text-[10px] text-red-500 mt-1">{errors.address}</p>}
                </div>

                {/* Nationality & City */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Kewarganegaraan <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <select
                        value={nationality}
                        onChange={(e) => { setNationality(e.target.value); setErrors((p) => ({ ...p, nationality: '' })); }}
                        className={`${inputCls('nationality')} pl-10 appearance-none`}
                      >
                        <option value="">Pilih</option>
                        <option value="WNI">WNI (Warga Negara Indonesia)</option>
                        <option value="WNA">WNA (Warga Negara Asing)</option>
                      </select>
                    </div>
                    {errors.nationality && <p className="text-[10px] text-red-500 mt-1">{errors.nationality}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Kota Domisili <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => { setCity(e.target.value); setErrors((p) => ({ ...p, city: '' })); }}
                      placeholder="Contoh: Purwakarta, Subang, Bandung"
                      className={inputCls('city')}
                    />
                    {errors.city && <p className="text-[10px] text-red-500 mt-1">{errors.city}</p>}
                  </div>
                </div>

                {/* Submit Step 1 Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md active:scale-98 transition-all flex items-center justify-center gap-2"
                  >
                    <span>{roleTab === 'Pemandu' ? 'Lanjut ke Verifikasi Akun Pemandu' : 'Lanjut ke Langkah 2'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </form>

              <div className="text-center pt-4 border-t border-slate-100 mt-4">
                <p className="text-xs text-slate-500">
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => setActiveScreen('login')}
                    className="font-bold text-[#0F172A] hover:text-[#B8860B] underline ml-1"
                  >
                    Masuk
                  </button>
                </p>
              </div>

            </div>
          )}

          {/* ─── STEP 2: INFORMASI WISATAWAN ─── */}
          {step === 'step2' && (
            <div className="flex flex-col flex-1">
              
              <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setStep('step1')}
                    className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <div className="w-6 h-1.5 rounded-full bg-[#B8860B]" />
                        <div className="w-6 h-1.5 rounded-full bg-[#B8860B]" />
                      </div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Langkah 2 dari 2</span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-[#0F172A] mt-0.5">
                      Preferensi Wisatawan & Keamanan
                    </h2>
                  </div>
                </div>
              </div>

              <form onSubmit={handleStep2Submit} className="space-y-5 flex-1">
                
                {/* Languages */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Bahasa yang Dikuasai <span className="text-red-500">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => { toggleLang(lang); setErrors((p) => ({ ...p, langs: '' })); }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                          selectedLangs.includes(lang)
                            ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                            : 'bg-white text-slate-600 border-slate-300 hover:border-[#B8860B]'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                  {errors.langs && <p className="text-[10px] text-red-500 mt-1">{errors.langs}</p>}
                </div>

                {/* Travel Preferences */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Preferensi Wisata Pilihan <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {TRAVEL_PREFS.map((pref) => {
                      const icons: Record<string, string> = { Alam: '🌿', Budaya: '🏛️', Petualangan: '⛰️', Kuliner: '🍜' };
                      return (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => { togglePref(pref); setErrors((p) => ({ ...p, prefs: '' })); }}
                          className={`p-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 ${
                            selectedPrefs.includes(pref)
                              ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                              : 'bg-white text-slate-600 border-slate-300 hover:border-[#B8860B]'
                          }`}
                        >
                          <span>{icons[pref]}</span>
                          <span>{pref}</span>
                        </button>
                      );
                    })}
                  </div>
                  {errors.prefs && <p className="text-[10px] text-red-500 mt-1">{errors.prefs}</p>}
                </div>

                {/* Emergency Contact */}
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-500" />
                    <span className="text-xs font-extrabold text-[#0F172A] uppercase tracking-wide">
                      Kontak Darurat (SOP Keamanan ZHS)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Nama Kontak <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={emergencyName}
                        onChange={(e) => { setEmergencyName(e.target.value); setErrors((p) => ({ ...p, emergencyName: '' })); }}
                        placeholder="Nama keluarga / kerabat"
                        className={inputCls('emergencyName')}
                      />
                      {errors.emergencyName && <p className="text-[10px] text-red-500 mt-0.5">{errors.emergencyName}</p>}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Nomor HP Darurat <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        value={emergencyPhone}
                        onChange={(e) => { setEmergencyPhone(e.target.value); setErrors((p) => ({ ...p, emergencyPhone: '' })); }}
                        placeholder="081234567890"
                        className={inputCls('emergencyPhone')}
                      />
                      {errors.emergencyPhone && <p className="text-[10px] text-red-500 mt-0.5">{errors.emergencyPhone}</p>}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-98"
                >
                  <span>{submitting ? 'Memproses Pendaftaran…' : 'Daftar & Verifikasi OTP'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* ─── OTP VERIFICATION ─── */}
          {step === 'otp' && (
            <div className="flex flex-col justify-between flex-1 py-4 space-y-6">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 border-2 border-[#B8860B]/40 rounded-2xl mx-auto flex items-center justify-center text-4xl bg-amber-50">
                  📱
                </div>
                <h2 className="text-2xl font-black text-[#0F172A]">Verifikasi Kode OTP</h2>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Kode verifikasi 8 digit telah dikirimkan ke email{' '}
                  <strong className="text-[#0F172A]">{email}</strong>
                </p>

                {/* 8 Digit OTP Boxes */}
                <div className="flex justify-center gap-1.5 sm:gap-2 pt-4">
                  {otp.map((digit, idx) => (
                    <div
                      key={idx}
                      className={`w-8 h-11 sm:w-10 sm:h-12 rounded-xl border-2 flex items-center justify-center text-lg sm:text-xl font-black transition-all ${
                        digit ? 'border-[#B8860B] text-[#0F172A] bg-amber-50/50' : 'border-slate-300 text-transparent bg-white'
                      }`}
                    >
                      {digit || '—'}
                    </div>
                  ))}
                </div>

                {/* Input ketik/tempel langsung (keyboard & paste) */}
                <div className="pt-2 max-w-[240px] mx-auto">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={OTP_LENGTH}
                    value={otp.join('')}
                    onChange={(e) => handleOtpInputChange(e.target.value)}
                    placeholder="Ketik atau tempel 8 digit OTP"
                    className="w-full text-center px-3 py-1.5 text-xs font-mono tracking-widest bg-slate-50 border border-slate-200 rounded-lg text-[#0F172A] focus:outline-none focus:border-[#B8860B]"
                  />
                </div>

                {/* Timer */}
                <div className="pt-2">
                  <div className={`text-base font-black ${secondsLeft < 60 ? 'text-red-500' : 'text-[#B8860B]'}`}>
                    {formatTimer(secondsLeft)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">Batas waktu verifikasi kode</p>
                  {otpError && <p className="text-xs text-red-500 mt-2 max-w-xs mx-auto font-semibold">{otpError}</p>}
                  {resendMsg && <p className={`text-xs mt-2 max-w-xs mx-auto font-semibold ${resendMsg.ok ? 'text-emerald-700' : 'text-red-500'}`}>{resendMsg.text}</p>}
                  {secondsLeft <= 240 && (
                    <button
                      type="button"
                      disabled={resending}
                      onClick={async () => {
                        setResending(true); setResendMsg(null);
                        try {
                          await resendSignUpOtp(email.trim());
                          setSecondsLeft(300);
                          setResendMsg({ ok: true, text: 'Kode baru dikirim. Periksa juga folder Spam/Promosi.' });
                        } catch (err: any) {
                          setResendMsg({ ok: false, text: /rate limit|429|seconds/i.test(String(err?.message)) ? 'Terlalu sering meminta kode. Tunggu beberapa menit lalu coba lagi.' : (err?.message ?? 'Gagal mengirim ulang kode.') });
                        } finally { setResending(false); }
                      }}
                      className="text-xs text-[#B8860B] font-bold underline mt-2 disabled:opacity-50"
                    >
                      {resending ? 'Mengirim…' : 'Kirim Ulang Kode'}
                    </button>
                  )}
                  <p className="text-[11px] text-slate-500 mt-2 max-w-xs mx-auto">Tidak menerima email? Cek folder Spam/Promosi dan pastikan alamat email benar.</p>
                </div>
              </div>

              {/* Numpad */}
              <div className="grid grid-cols-3 gap-y-3 gap-x-5 px-6 max-w-xs mx-auto w-full">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleKeypadPress(num)}
                    className="h-12 text-xl font-bold text-[#0F172A] hover:bg-slate-100 rounded-xl transition-colors active:scale-95"
                  >
                    {num}
                  </button>
                ))}
                <div />
                <button
                  type="button"
                  onClick={() => handleKeypadPress('0')}
                  className="h-12 text-xl font-bold text-[#0F172A] hover:bg-slate-100 rounded-xl transition-colors active:scale-95"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => handleKeypadPress('backspace')}
                  className="h-12 flex items-center justify-center text-[#0F172A] hover:bg-slate-100 rounded-xl transition-colors active:scale-95"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* ─── SUCCESS ─── */}
          {step === 'success' && (
            <div className="flex flex-col items-center justify-center flex-1 py-12 space-y-6 text-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 border border-emerald-500/30">
                  <ShieldCheck className="w-14 h-14" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
              </div>

              <div className="space-y-2 max-w-sm">
                <h2 className="text-2xl font-black text-[#0F172A]">Pendaftaran Berhasil!</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Akun Wisatawan Anda telah aktif. Selamat menjelajahi hidden spot nusantara bersama pemandu berlisensi resmi ZHS!
                </p>
              </div>

              <div className="w-full max-w-sm space-y-3">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-950 font-bold">
                  🎉 +100 Poin Selamat Datang Telah Masuk ke Akun Anda!
                </div>
                <button
                  type="button"
                  onClick={() => void hydrateUser({ navigate: true })}
                  className="w-full py-3.5 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-98"
                >
                  <span>Masuk ke Beranda ZHS</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};