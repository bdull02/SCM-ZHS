import React, { useRef, useState } from 'react';
import { uploadAvatar } from '../../services/tourismService';
import { useAppStore } from '../../store/useAppStore';
import { useLanguage } from '../../lib/i18n';
import { ImageCropModal } from '../ImageCropModal';
import { 
  ArrowLeft, Star, Clock, Ticket, Gift, Moon, 
  Bell, Globe, HelpCircle, UserCheck, LogOut, Check, ChevronRight, Camera,
  ShieldCheck, MapPin, User, Mail, Phone, Calendar, Heart
} from 'lucide-react';

export const ProfileScreen: React.FC = () => {
  const { 
    currentUser, 
    updateUserProfile, 
    logout, 
    signIn,
    setActiveScreen, 
    darkMode, 
    setDarkMode, 
    selectedLanguage, 
    setSelectedLanguage 
  } = useAppStore();

  const [isEditing, setIsEditing] = useState(false);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const { tr } = useLanguage();
  const isGuide = currentUser?.role === 'pemandu';

  // Edit profile form state
  const [name, setName] = useState(currentUser?.name || '');
  const isoToDisplay = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '');
  const displayToIso = (v: string) => {
    const m = v.trim().match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
  };

  const [gender, setGender] = useState(currentUser?.gender || '');
  const [birthDate, setBirthDate] = useState(isoToDisplay(currentUser?.birthDate));
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email] = useState(currentUser?.email || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [country, setCountry] = useState(currentUser?.country || 'Indonesia');
  const [emergencyName, setEmergencyName] = useState(currentUser?.emergencyContact?.name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(currentUser?.emergencyContact?.phone || '');
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [cropState, setCropState] = useState<{ src: string; name: string } | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);

  const handleAvatarPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentUser) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('File harus berupa gambar.');
      return;
    }
    setAvatarError('');
    const objectUrl = URL.createObjectURL(file);
    setCropState({ src: objectUrl, name: file.name });
  };

  const handleCropConfirm = async (croppedFile: File) => {
    if (!currentUser) return;
    if (cropState?.src.startsWith('blob:')) URL.revokeObjectURL(cropState.src);
    setCropState(null);
    setUploading(true);
    setAvatarError('');
    try {
      const url = await uploadAvatar(currentUser.id, croppedFile);
      updateUserProfile({ avatar: url });
    } catch (err: any) {
      setAvatarError(err?.message ?? 'Gagal mengunggah foto.');
    } finally {
      setUploading(false);
    }
  };

  const languages = ['Bahasa Indonesia', 'English'];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name,
      phone,
      gender,
      birthDate: displayToIso(birthDate),
      address,
      city,
      country,
      emergencyContact: {
        name: emergencyName,
        phone: emergencyPhone
      }
    });
    setIsEditing(false);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen pb-24 flex items-center justify-center bg-[#F2F4F7] text-[#2B2B2B] px-4">
        <div className="max-w-md w-full mx-auto px-6 py-10 text-center space-y-4 bg-white border border-slate-200 rounded-3xl shadow-sm">
          <div className="w-16 h-16 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-3xl">
            👤
          </div>
          <h2 className="text-xl font-black text-[#2B2B2B]">
            Belum Masuk ke Akun
          </h2>
          <p className="text-xs text-[#7A818C] max-w-xs mx-auto leading-relaxed">
            Silakan masuk sebagai Wisatawan atau Pemandu untuk melihat profil, poin loyalitas, e-tiket dan voucher Anda.
          </p>
          <button
            onClick={() => setActiveScreen('login')}
            className="w-full py-3.5 bg-[#1F3A5F] hover:bg-[#162B46] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all active:scale-98"
          >
            Masuk ke Akun
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-24 ${darkMode ? 'bg-[#0E1A2B] text-slate-100' : 'bg-[#F2F4F7] text-[#2B2B2B]'}`}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#2B2B2B] dark:text-white tracking-tight">
              {isEditing ? 'Edit Profil' : (isGuide ? 'Pengaturan Profil Pemandu' : 'Profil Pengguna')}
            </h1>
            <p className="text-xs text-[#7A818C] mt-0.5">
              {isEditing ? 'Perbarui informasi dan data akun Anda' : 'Kelola preferensi akun, keamanan, dan pengaturan aplikasi'}
            </p>
          </div>

          {isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-[#7A818C] hover:text-[#2B2B2B] dark:hover:text-white transition-all cursor-pointer shadow-2xs"
            >
              Batal
            </button>
          )}
        </div>
        
        {/* EDIT PROFILE FORM */}
        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm animate-in fade-in">
            {/* Avatar upload */}
            <div className="text-center space-y-2">
              <div className="relative w-24 h-24 mx-auto">
                <img
                  src={currentUser?.avatar}
                  alt="Profile"
                  className="w-full h-full rounded-full object-cover border-4 border-[#B8860B] shadow-md"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => avatarInput.current?.click()}
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-[#0F172A] text-white shadow-md disabled:opacity-60 hover:bg-[#1E293B]"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={(e) => void handleAvatarPick(e)} />
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => avatarInput.current?.click()}
                className="text-xs font-bold text-[#B8860B] hover:underline disabled:opacity-60 block mx-auto"
              >
                {uploading ? 'Mengunggah Foto…' : 'Ubah Foto Profil'}
              </button>
              {avatarError && <p className="text-[11px] text-red-500 font-semibold">{avatarError}</p>}
            </div>

            {/* Informasi Pribadi */}
            <div className="space-y-4 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B8860B] border-b pb-2">
                Informasi Akun & Pribadi
              </h3>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  >
                    <option value="">Pilih</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Tanggal Lahir (DD/MM/YYYY)
                  </label>
                  <input
                    type="text"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    placeholder="Contoh: 15/08/1995"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Nomor HP
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Email (Akun)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={email}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 dark:bg-slate-800 dark:border-slate-700 text-xs text-slate-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Kota Domisili
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Contoh: Purwakarta, Bandung"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Negara
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs font-medium text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>
            </div>

            {/* Kontak Darurat */}
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 dark:bg-slate-800/60 dark:border-slate-700 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-red-600 flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-red-500" />
                <span>Kontak Darurat (SOP Keamanan Tur)</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Nama Kontak
                  </label>
                  <input
                    type="text"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="Nama kerabat"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Nomor HP Darurat
                  </label>
                  <input
                    type="text"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:bg-slate-800 dark:border-slate-700 text-xs text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-[#B8860B] hover:bg-[#996F08] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all active:scale-98"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        ) : (
          /* PROFILE DASHBOARD */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Card: User Identity & Poin */}
            <div className="lg:col-span-5 space-y-5">
              
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 text-center space-y-4 shadow-sm">
                <div className="relative w-24 h-24 mx-auto">
                  <img
                    src={currentUser?.avatar}
                    alt="Profile"
                    className="w-full h-full rounded-full object-cover border-4 border-[#B8860B] shadow-md"
                  />
                  <span className="w-5 h-5 rounded-full bg-emerald-500 border-2 border-white absolute bottom-0 right-1" />
                </div>

                <div>
                  {/* TEKS NAMA PENGGUNA JELAS & TEGAS (FIX WARNA NYARUH) */}
                  <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-white tracking-tight">
                    {currentUser?.name}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {currentUser?.email}
                  </p>
                  
                  <span className="inline-block mt-2 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
                    {currentUser?.role === 'pemandu' ? 'Pemandu Lisensi BNSP' : 'Wisatawan Terverifikasi'}
                  </span>
                </div>

                <button
                  onClick={() => setIsEditing(true)}
                  className="w-full py-2.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-extrabold rounded-xl uppercase tracking-wider shadow-sm transition-all active:scale-98"
                >
                  {tr('Kelola Profil', 'Manage Profile')}
                </button>
              </div>

              {/* Points / Guide Status Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-[#B8860B] fill-[#B8860B]" />
                    <span className="text-xl font-black text-[#0F172A] dark:text-white">
                      {isGuide ? tr('Mitra Terverifikasi', 'Verified Partner') : `${currentUser?.points.toLocaleString('id-ID')} ${tr('Poin', 'Points')}`}
                    </span>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300">
                    {isGuide ? 'BNSP Lisensi' : tr('Tier Aktif', 'Active Tier')}
                  </span>
                </div>

                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="w-full h-full bg-gradient-to-r from-[#B8860B] to-amber-400 rounded-full" />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 font-semibold pt-1">
                  <span>{isGuide ? 'Pemandu Cagar Budaya & Wisata' : (currentUser?.level || 'Explorer Nusantara')}</span>
                  {isGuide ? (
                    <button onClick={() => setActiveScreen('guide-dashboard')} className="text-[11px] text-[#B8860B] font-bold hover:underline">
                      Ke Dashboard →
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#B8860B] font-bold">{tr('Tukar Voucher →', 'Redeem Vouchers →')}</span>
                  )}
                </div>
              </div>

            </div>

            {/* Right Card: Aktivitas, Pengaturan & Fitur */}
            <div className="lg:col-span-7 space-y-5">
              
              {/* Aktivitas Pemandu / Wisatawan */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 block">
                  {isGuide ? 'MENU & OPERASIONAL PEMANDU' : tr('AKTIVITAS SAYA', 'MY ACTIVITY')}
                </span>

                {isGuide ? (
                  <>
                    <button
                      onClick={() => setActiveScreen('guide-dashboard')}
                      className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[#0F172A] dark:text-white block">Dashboard Operasional & Booking</span>
                          <span className="text-[10px] text-slate-400">Kelola reservasi masuk dan pencairan dana escrow</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>

                    <button
                      onClick={() => setActiveScreen('direct-chat')}
                      className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                          <Ticket className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[#0F172A] dark:text-white block">Chat Wisatawan</span>
                          <span className="text-[10px] text-slate-400">Komunikasi langsung dengan tamu tur Anda</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setActiveScreen('booking-detail')}
                      className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                          <Clock className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-[#0F172A] dark:text-white">{tr('Riwayat Booking Tur', 'Tour Booking History')}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      onClick={() => setActiveScreen('live-tour')}
                      className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                          <Ticket className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-[#0F172A] dark:text-white">{tr('E-Tiket & Jadwal Aktif', 'E-Tickets & Active Schedule')}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      onClick={() => setActiveScreen('voucher')}
                      className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                          <Gift className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-[#0F172A] dark:text-white">{tr('Voucher & Rewards Promo', 'Promo Vouchers & Rewards')}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </>
                )}
              </div>

              {/* Pengaturan & Aksesibilitas */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 block">
                  {tr('PENGATURAN & PREFERENSI', 'SETTINGS & PREFERENCES')}
                </span>

                {/* Mode Gelap */}
                <div className="w-full p-3 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300">
                      <Moon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[#0F172A] dark:text-white block">{tr('Tampilan Gelap', 'Dark Mode')}</span>
                      <span className="text-[10px] text-slate-400">{tr('Sesuaikan kenyamanan mata', 'Adjust eye comfort')}</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={darkMode}
                    onChange={(e) => setDarkMode(e.target.checked)}
                    className="w-5 h-5 accent-[#B8860B] cursor-pointer"
                  />
                </div>

                {/* Notifikasi */}
                <button
                  onClick={() => setActiveScreen('notifications')}
                  className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                      <Bell className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-[#0F172A] dark:text-white">{tr('Notifikasi & Peringatan Tur', 'Notifications & Tour Alerts')}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </button>

                {/* Bahasa */}
                <button
                  onClick={() => setLangModalOpen(true)}
                  className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                      <Globe className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-[#0F172A] dark:text-white">{tr('Bahasa Aplikasi', 'App Language')}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#B8860B]">{selectedLanguage}</span>
                </button>
              </div>

              {/* Bantuan & Role Switch */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 block">
                  {tr('BANTUAN & MITRA', 'HELP & PARTNER')}
                </span>

                <button
                  onClick={() => setActiveScreen('help-center')}
                  className="w-full p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:text-[#B8860B]">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-[#0F172A] dark:text-white">{tr('Pusat Bantuan & Layanan Escrow (FAQ)', 'Help Center & Escrow Support (FAQ)')}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </button>

                {isGuide ? (
                  <div className="p-3 bg-amber-50/70 dark:bg-slate-800/50 rounded-2xl border border-amber-200/80 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <strong className="text-xs font-bold block text-[#2B2B2B] dark:text-white">
                        Dashboard Operasional Pemandu
                      </strong>
                      <span className="text-[11px] text-[#7A818C]">
                        Kembali ke operasional dan monitor tamu
                      </span>
                    </div>
                    <button
                      onClick={() => setActiveScreen('guide-dashboard')}
                      className="px-3.5 py-1.5 bg-[#1F3A5F] hover:bg-[#162B46] text-white text-[11px] font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                    >
                      Buka Dashboard
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50/60 dark:bg-slate-800/50 rounded-2xl border border-amber-200/70 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-slate-700 text-[#E0A93A] flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <strong className="text-xs font-bold block text-[#2B2B2B] dark:text-white">
                          Punya Akun Mitra Pemandu?
                        </strong>
                        <span className="text-[11px] text-[#7A818C] block leading-tight mt-0.5">
                          Akun Wisatawan dan Mitra Pemandu terpisah. Beralih ke akun Pemandu untuk membuka panel operasional.
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={async () => {
                          await signIn('pemandu@zamzam.id', '12345678');
                        }}
                        className="flex-1 py-2 bg-[#1F3A5F] hover:bg-[#162B46] text-white text-[11px] font-bold rounded-xl transition-all shadow-xs cursor-pointer text-center"
                      >
                        Beralih ke Akun Pemandu
                      </button>
                      <button
                        onClick={() => {
                          logout();
                          setActiveScreen('login');
                        }}
                        className="px-3 py-2 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-[#7A818C] dark:text-slate-200 text-[11px] font-bold rounded-xl border border-slate-200 dark:border-slate-600 transition-all cursor-pointer"
                      >
                        Login Lain
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="w-full py-3.5 bg-red-50 hover:bg-red-100 text-red-600 font-extrabold text-xs uppercase tracking-wider rounded-2xl flex items-center justify-center gap-2 transition-colors border border-red-200"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar dari Akun</span>
              </button>

            </div>

          </div>
        )}

      </div>

      {/* MODAL PILIH BAHASA */}
      {langModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-base text-[#0F172A] dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
              {tr('Pilih Bahasa Aplikasi', 'Select App Language')}
            </h3>

            <div className="space-y-1.5">
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setSelectedLanguage(lang);
                    setLangModalOpen(false);
                  }}
                  className={`w-full p-3 rounded-xl flex items-center justify-between text-xs font-semibold transition-colors ${
                    selectedLanguage === lang
                      ? 'bg-[#FFFFF0] text-[#B8860B] border border-[#B8860B]/30 font-bold'
                      : 'hover:bg-slate-50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{lang}</span>
                  {selectedLanguage === lang && <Check className="w-4 h-4 text-[#B8860B]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CROP FOTO PROFIL */}
      {cropState && (
        <ImageCropModal
          src={cropState.src}
          fileName={cropState.name}
          aspectRatio={1}
          circleMask={true}
          title="Sesuaikan & Crop Foto Profil"
          onCancel={() => {
            if (cropState.src.startsWith('blob:')) URL.revokeObjectURL(cropState.src);
            setCropState(null);
          }}
          onConfirm={(croppedFile) => void handleCropConfirm(croppedFile)}
        />
      )}

    </div>
  );
};