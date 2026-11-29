import React from 'react';
import { useAppStore } from '../store/useAppStore';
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
    <header className={`sticky top-0 z-40 transition-all shadow-xs selection:bg-[#B8860B] selection:text-white border-b px-3 sm:px-6 md:px-8 py-2.5 sm:py-3 ${
      darkMode 
        ? 'bg-[#0F172A]/95 text-white border-slate-800 backdrop-blur-md' 
        : 'bg-white/95 text-[#0F172A] border-[#0F172A]/10 backdrop-blur-md'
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
              <span className={`font-black text-sm sm:text-base tracking-tight transition-colors group-hover:text-[#B8860B] truncate max-w-[155px] sm:max-w-none ${
                darkMode ? 'text-white' : 'text-[#0F172A]'
              }`}>
                Zamzam Hidden Spot
              </span>
              {isGuide ? (
                <span className="hidden sm:inline-block text-[10px] bg-amber-500/20 text-amber-400 border border-amber-500/40 px-2 py-0.5 rounded-full font-bold">
                  Portal Pemandu BNSP
                </span>
              ) : currentUser ? (
                <span className={`hidden sm:inline-block text-[10px] border px-2 py-0.5 rounded-full font-bold ${
                  darkMode 
                    ? 'bg-[#B8860B]/20 text-[#B8860B] border-[#B8860B]/40' 
                    : 'bg-[#FFFFF0] text-[#B8860B] border-[#B8860B]/30'
                }`}>
                  Wisatawan
                </span>
              ) : (
                <span className={`hidden sm:inline-block text-[10px] border px-2 py-0.5 rounded-full font-bold ${
                  darkMode 
                    ? 'bg-slate-800 text-slate-300 border-slate-700' 
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}>
                  Platform Wisata & Escrow
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#B8860B] font-semibold hidden sm:block">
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
                  ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                  : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
              }`}
            >
              Jelajahi Wisata
            </button>
          ) : isGuide ? (
            /* 2. KONDISI PEMANDU (SUDAH LOGIN) */
            <>
              <button
                onClick={() => setActiveScreen('guide-dashboard')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeScreen === 'guide-dashboard'
                    ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#B8860B]" />
                <span>Dashboard Operasional & Booking</span>
              </button>

              <button
                onClick={() => setActiveScreen('direct-chat')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeScreen === 'direct-chat'
                    ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#B8860B]" />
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
                    ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Beranda
              </button>

              <button
                onClick={() => setActiveScreen('explore')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'explore'
                    ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Jelajahi Wisata
              </button>

              <button
                onClick={() => setActiveScreen('booking-detail')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'booking-detail'
                    ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Riwayat Booking
              </button>

              <button
                onClick={() => setActiveScreen('voucher')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'voucher'
                    ? darkMode ? 'text-white bg-slate-800 shadow-xs' : 'text-white bg-[#0F172A] shadow-xs'
                    : darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Voucher Promo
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
                ? 'bg-amber-950/40 text-amber-300 border-amber-800/60 hover:bg-amber-900/40' 
                : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
            }`}
          >
            <MessageSquareText className="w-4 h-4 text-[#B8860B]" />
            <span className="hidden sm:inline">Tanya AI</span>
          </button>

          {/* GUEST: DAFTAR, JADI PEMANDU, & MASUK / LOGIN */}
          {isGuest ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveScreen('register')}
                className={`text-xs font-bold px-4 py-2 rounded-full border transition-colors hidden sm:block ${
                  darkMode 
                    ? 'text-slate-200 border-slate-700 hover:bg-slate-800' 
                    : 'text-[#0F172A] border-slate-300 hover:bg-slate-100'
                }`}
              >
                Daftar
              </button>

              <button
                id="btn-guide-register-nav"
                onClick={() => setActiveScreen('guide-register')}
                className={`text-xs font-bold px-4 py-2 rounded-full border transition-colors hidden sm:block ${
                  darkMode 
                    ? 'text-[#B8860B] border-[#B8860B]/40 bg-[#B8860B]/10 hover:bg-[#B8860B]/20' 
                    : 'text-[#B8860B] border-[#B8860B]/40 bg-[#FFFFF0] hover:bg-[#B8860B]/10'
                }`}
              >
                Jadi Pemandu
              </button>

              <button
                id="btn-nav-login-right"
                onClick={() => setActiveScreen('login')}
                className={`text-xs font-bold px-3 py-1.5 sm:px-5 sm:py-2 rounded-full shadow-sm transition-transform active:scale-95 flex items-center gap-1.5 ${
                  darkMode 
                    ? 'bg-[#B8860B] hover:bg-[#996F08] text-white' 
                    : 'bg-[#0F172A] hover:bg-[#1E293B] text-white'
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
                  darkMode ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-[#0F172A]'
                }`}
                title="Notifikasi"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="min-w-4 h-4 px-1 bg-red-500 text-white text-[9px] font-extrabold rounded-full absolute -top-0.5 -right-0.5 flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Profile Avatar & Name */}
              <div 
                onClick={() => setActiveScreen('profile')}
                className={`flex items-center gap-2 cursor-pointer p-1.5 rounded-full transition-all border ${
                  activeScreen === 'profile'
                    ? 'border-[#B8860B] ring-2 ring-[#B8860B]/30 bg-amber-500/10'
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
                    isGuide ? 'border-amber-400' : 'border-[#B8860B]'
                  }`}
                />
                <span className={`hidden lg:inline text-xs font-extrabold pr-1 ${
                  darkMode ? 'text-white' : 'text-[#0F172A]'
                }`}>
                  {currentUser?.name?.split(' ')[0]}
                </span>
              </div>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="p-2 text-slate-400 hover:text-red-400 rounded-xl hover:bg-red-500/10 transition-colors"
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
  const isGuide = currentUser?.role === 'pemandu';
  const isGuest = !currentUser;

  const navBg = darkMode 
    ? 'bg-[#0F172A]/95 text-white border-slate-800 backdrop-blur-md' 
    : 'bg-white/95 text-slate-800 border-slate-200 backdrop-blur-md';

  if (isGuest) {
    return (
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-around border-t shadow-lg ${navBg}`}>
        <button
          onClick={() => setActiveScreen('welcome')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'welcome' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Beranda</span>
        </button>

        <button
          onClick={() => setActiveScreen('explore')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'explore' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Jelajahi</span>
        </button>

        <button
          onClick={() => setActiveScreen('help-center')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'help-center' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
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
            activeScreen === 'guide-dashboard' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setActiveScreen('direct-chat')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'direct-chat' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Chat</span>
        </button>

        <button
          onClick={() => setActiveScreen('profile')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'profile' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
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
          activeScreen === 'home' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <Home className="w-5 h-5" />
        <span>Beranda</span>
      </button>

      <button
        onClick={() => setActiveScreen('explore')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'explore' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <Compass className="w-5 h-5" />
        <span>Jelajahi</span>
      </button>

      <button
        onClick={() => setActiveScreen('booking-detail')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'booking-detail' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <Receipt className="w-5 h-5" />
        <span>Pesanan</span>
      </button>

      <button
        onClick={() => setActiveScreen('voucher')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'voucher' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <Gift className="w-5 h-5" />
        <span>Voucher</span>
      </button>

      <button
        onClick={() => setActiveScreen('profile')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold py-1 px-2 ${
          activeScreen === 'profile' ? 'text-[#B8860B]' : darkMode ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <User className="w-5 h-5" />
        <span>Profil</span>
      </button>
    </nav>
  );
};

export const DesktopFooter: React.FC = () => {
  return null;
};