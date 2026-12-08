import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { useLanguage } from '../lib/i18n';
import type { ScreenType } from '../store/useAppStore';
import { LogoZH } from './LogoZH';
import { 
  Home, Compass, Receipt, Gift, User, Bell, 
  MessageSquareText, LogOut, MessageSquare, 
  LogIn, LayoutDashboard, Download, Sparkles, HelpCircle
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { 
    currentUser, 
    activeScreen, 
    setActiveScreen, 
    toggleAiDrawer, 
    logout,
    notifications,
    darkMode
  } = useAppStore();
  const { tr } = useLanguage();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const isGuide = currentUser?.role === 'pemandu';
  const isGuest = !currentUser;

  const handleBrandClick = () => {
    if (isGuide) {
      setActiveScreen('guide-dashboard');
    } else if (currentUser) {
      setActiveScreen('home');
    } else {
      setActiveScreen('welcome');
    }
  };

  return (
    <header className={`sticky top-0 z-40 transition-all shadow-xs selection:bg-[#F5B97A] selection:text-[#1F3A5F] border-b px-3 sm:px-6 md:px-8 py-2.5 sm:py-3 ${
      darkMode 
        ? 'bg-[#111C2E]/95 text-white border-slate-800 backdrop-blur-md' 
        : 'bg-white/95 text-[#2B2B2B] border-slate-200 backdrop-blur-md'
    }`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        
        {/* Brand Logo & Name */}
        <div 
          onClick={handleBrandClick}
          className="flex items-center gap-2 sm:gap-3 cursor-pointer group min-w-0 shrink"
        >
          <LogoZH size={34} withContainer={true} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className={`font-black text-sm sm:text-base tracking-tight transition-colors group-hover:text-[#1F3A5F] dark:group-hover:text-[#F5B97A] truncate max-w-[155px] sm:max-w-none ${
                darkMode ? 'text-white' : 'text-[#1F3A5F]'
              }`}>
                Zamzam Hidden Spot
              </span>
              {isGuide ? (
                <span className="hidden sm:inline-block text-[10px] bg-[#F5B97A]/25 text-[#1F3A5F] dark:text-[#F5B97A] border border-[#F5B97A]/40 px-2 py-0.5 rounded-full font-bold">
                  {tr('Portal Pemandu BNSP', 'BNSP Guide Portal')}
                </span>
              ) : currentUser ? (
                <span className={`hidden sm:inline-block text-[10px] border px-2 py-0.5 rounded-full font-bold ${
                  darkMode 
                    ? 'bg-[#F5B97A]/20 text-[#F5B97A] border-[#F5B97A]/40' 
                    : 'bg-[#F2F4F7] text-[#1F3A5F] border-[#1F3A5F]/20'
                }`}>
                  {tr('Wisatawan', 'Tourist')}
                </span>
              ) : (
                <span className={`hidden sm:inline-block text-[10px] border px-2 py-0.5 rounded-full font-bold ${
                  darkMode 
                    ? 'bg-slate-800 text-slate-300 border-slate-700' 
                    : 'bg-[#F2F4F7] text-[#7A818C] border-slate-200'
                }`}>
                  {tr('Platform Wisata & Escrow', 'Tourism & Escrow Platform')}
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#7A818C] dark:text-[#F5B97A]/80 font-semibold hidden sm:block">
              #Guided by Knowledge & Insight
            </p>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-2">
          {isGuest ? (
            /* 1. KONDISI BELUM LOGIN (GUEST) */
            <button
              onClick={() => setActiveScreen('explore')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeScreen === 'explore'
                  ? 'text-white bg-[#1F3A5F] shadow-xs'
                  : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
              }`}
            >
              {tr('Jelajahi Wisata', 'Explore Tours')}
            </button>
          ) : isGuide ? (
            /* 2. KONDISI PEMANDU (SUDAH LOGIN) */
            <>
              <button
                onClick={() => setActiveScreen('guide-dashboard')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeScreen === 'guide-dashboard'
                    ? 'text-white bg-[#1F3A5F] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#F5B97A]" />
                <span>{tr('Dashboard Operasional & Booking', 'Operations & Booking Dashboard')}</span>
              </button>

              <button
                onClick={() => setActiveScreen('direct-chat')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeScreen === 'direct-chat'
                    ? 'text-white bg-[#1F3A5F] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#F5B97A]" />
                <span>Chat Wisatawan</span>
              </button>
            </>
          ) : (
            /* 3. KONDISI WISATAWAN (SUDAH LOGIN) */
            <>
              <button
                onClick={() => setActiveScreen('home')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'home'
                    ? 'text-white bg-[#1F3A5F] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
                }`}
              >
                {tr('Beranda', 'Home')}
              </button>

              <button
                onClick={() => setActiveScreen('explore')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'explore'
                    ? 'text-white bg-[#1F3A5F] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
                }`}
              >
                {tr('Jelajahi Wisata', 'Explore Tours')}
              </button>

              <button
                onClick={() => setActiveScreen('booking-detail')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'booking-detail'
                    ? 'text-white bg-[#1F3A5F] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
                }`}
              >
                {tr('Riwayat Booking', 'My Bookings')}
              </button>

              <button
                onClick={() => setActiveScreen('voucher')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'voucher'
                    ? 'text-white bg-[#1F3A5F] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100'
                }`}
              >
                {tr('Voucher Promo', 'Promo Vouchers')}
              </button>
            </>
          )}
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          
          {/* AI Trigger */}
          <button
            id="nav-ai-btn"
            onClick={() => toggleAiDrawer()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-2xs transition-all ${
              darkMode 
                ? 'bg-[#1F3A5F]/40 text-[#F5B97A] border-[#F5B97A]/40 hover:bg-[#1F3A5F]/60' 
                : 'bg-[#F2F4F7] text-[#1F3A5F] border-[#1F3A5F]/20 hover:bg-slate-200'
            }`}
          >
            <img
              src="/phoenix-logo.png"
              alt="Phoenix AI"
              className="w-5 h-5 rounded-full object-cover bg-white border border-[#F5B97A]/70 shrink-0"
            />
            <span className="hidden sm:inline">{tr('Tanya Phoenix', 'Ask Phoenix')}</span>
          </button>

          {/* GUEST: DAFTAR, JADI PEMANDU, & MASUK / LOGIN */}
          {isGuest ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveScreen('register')}
                className={`text-xs font-bold px-4 py-2 rounded-full border transition-colors hidden sm:block ${
                  darkMode 
                    ? 'text-slate-200 border-slate-700 hover:bg-slate-800' 
                    : 'text-[#2B2B2B] border-slate-300 hover:bg-slate-100'
                }`}
              >
                Daftar
              </button>

              <button
                id="btn-guide-register-nav"
                onClick={() => setActiveScreen('guide-register')}
                className={`text-xs font-bold px-4 py-2 rounded-full border transition-colors hidden sm:block ${
                  darkMode 
                    ? 'text-[#F5B97A] border-[#F5B97A]/40 bg-[#F5B97A]/10 hover:bg-[#F5B97A]/20' 
                    : 'text-[#1F3A5F] border-[#1F3A5F]/30 bg-[#F2F4F7] hover:bg-[#1F3A5F]/10'
                }`}
              >
                Jadi Pemandu
              </button>

              <button
                id="btn-nav-login-right"
                onClick={() => setActiveScreen('login')}
                className={`text-xs font-bold px-3 py-1.5 sm:px-5 sm:py-2 rounded-full shadow-sm transition-transform active:scale-95 flex items-center gap-1.5 ${
                  darkMode 
                    ? 'bg-[#F5B97A] hover:bg-[#E5A866] text-[#1F3A5F]' 
                    : 'bg-[#1F3A5F] hover:bg-[#162B46] text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="sm:hidden">Masuk</span>
                <span className="hidden sm:inline">Masuk / Login</span>
              </button>
            </div>
          ) : (
            /* AUTHENTICATED USER (LOGGED IN WISATAWAN OR PEMANDU) */
            <div className="flex items-center gap-2.5">
              {/* Notifikasi Bell */}
              <button
                onClick={() => setActiveScreen('notifications')}
                className={`p-2 rounded-full relative transition-colors ${
                  darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-[#2B2B2B]'
                }`}
                title="Notifikasi"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="min-w-4 h-4 px-1 bg-[#C94A4A] text-white text-[9px] font-extrabold rounded-full absolute -top-0.5 -right-0.5 flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Profile Avatar & Name */}
              <div 
                onClick={() => setActiveScreen('profile')}
                className={`flex items-center gap-2 cursor-pointer p-1.5 rounded-full transition-all border ${
                  activeScreen === 'profile'
                    ? 'border-[#F5B97A] ring-2 ring-[#F5B97A]/30 bg-[#F5B97A]/10'
                    : darkMode 
                      ? 'hover:bg-slate-800 border-slate-700 bg-slate-800/50' 
                      : 'hover:bg-slate-100 border-slate-200 bg-white'
                }`}
                title="Buka Pengaturan Profil"
              >
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                  alt="Avatar"
                  className={`w-7 h-7 rounded-full object-cover border-2 ${
                    isGuide ? 'border-[#F5B97A]' : 'border-[#1F3A5F]'
                  }`}
                />
                <span className={`hidden lg:inline text-xs font-extrabold pr-1 ${
                  darkMode ? 'text-white' : 'text-[#2B2B2B]'
                }`}>
                  {currentUser?.name?.split(' ')[0]}
                </span>
              </div>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="p-2 text-[#7A818C] hover:text-[#C94A4A] rounded-xl hover:bg-red-500/10 transition-colors"
                title="Keluar dari akun"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>

      </div>
    </header>
  );
};

export const BottomNav: React.FC = () => {
  const { currentUser, activeScreen, setActiveScreen, darkMode } = useAppStore();
  const { tr } = useLanguage();
  const isGuide = currentUser?.role === 'pemandu';
  const isGuest = !currentUser;

  const navBg = darkMode 
    ? 'bg-[#111C2E]/95 text-white border-slate-800 backdrop-blur-md' 
    : 'bg-white/95 text-[#2B2B2B] border-slate-200 backdrop-blur-md';

  if (isGuest) {
    return (
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-around border-t shadow-lg ${navBg}`}>
        <button
          onClick={() => setActiveScreen('welcome')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'welcome' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Beranda</span>
        </button>

        <button
          onClick={() => setActiveScreen('explore')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'explore' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Jelajahi</span>
        </button>

        <button
          onClick={() => setActiveScreen('help-center')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'help-center' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
          }`}
        >
          <HelpCircle className="w-5 h-5" />
          <span>Bantuan</span>
        </button>
      </nav>
    );
  }

  if (isGuide) {
    return (
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-around border-t shadow-lg ${navBg}`}>
        <button
          onClick={() => setActiveScreen('guide-dashboard')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'guide-dashboard' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setActiveScreen('direct-chat')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'direct-chat' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Chat</span>
        </button>

        <button
          onClick={() => setActiveScreen('profile')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'profile' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Profil</span>
        </button>
      </nav>
    );
  }

  return (
    <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 px-2 sm:px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-around border-t shadow-lg ${navBg}`}>
      <button
        onClick={() => setActiveScreen('home')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'home' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
        }`}
      >
        <Home className="w-5 h-5" />
        <span>{tr('Beranda', 'Home')}</span>
      </button>

      <button
        onClick={() => setActiveScreen('explore')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'explore' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
        }`}
      >
        <Compass className="w-5 h-5" />
        <span>{tr('Jelajahi', 'Explore')}</span>
      </button>

      <button
        onClick={() => setActiveScreen('booking-detail')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'booking-detail' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
        }`}
      >
        <Receipt className="w-5 h-5" />
        <span>{tr('Pesanan', 'Bookings')}</span>
      </button>

      <button
        onClick={() => setActiveScreen('voucher')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'voucher' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
        }`}
      >
        <Gift className="w-5 h-5" />
        <span>{tr('Voucher', 'Vouchers')}</span>
      </button>

      <button
        onClick={() => setActiveScreen('profile')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'profile' ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : darkMode ? 'text-slate-400' : 'text-[#7A818C]'
        }`}
      >
        <User className="w-5 h-5" />
        <span>{tr('Profil', 'Profile')}</span>
      </button>
    </nav>
  );
};

export const DesktopFooter: React.FC = () => {
  return null;
};