import React from 'react';
import { useAppStore } from '../store/useAppStore';
import type { ScreenType } from '../store/useAppStore';
import { LogoZH } from './LogoZH';
import { 
  Home, Compass, Receipt, Gift, User, Bell, 
  MessageSquareText, LogOut, MessageSquare, 
  LogIn, LayoutDashboard, Download, Sparkles
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { 
    currentUser, 
    activeScreen, 
    setActiveScreen, 
    toggleAiDrawer, 
    logout,
    notifications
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

  const handleDownloadGuideBook = () => {
    alert('Mengunduh Buku Panduan Resmi Mitra Pemandu ZHS (Format PDF). Silakan pelajari SOP pendampingan, standar etika cagar budaya, dan alur escrow.');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0F172A]/10 px-4 md:px-8 py-3 transition-all shadow-xs selection:bg-[#B8860B] selection:text-white">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo & Name */}
        <div 
          onClick={handleBrandClick}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <LogoZH size={38} withContainer={true} />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[#0F172A] font-black text-base tracking-tight group-hover:text-[#B8860B] transition-colors">
                Zamzam Hidden Spot
              </span>
              {isGuide ? (
                <span className="hidden sm:inline-block text-[10px] bg-amber-50 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full font-bold">
                  Portal Pemandu BNSP
                </span>
              ) : currentUser ? (
                <span className="hidden sm:inline-block text-[10px] bg-[#FFFFF0] text-[#B8860B] border border-[#B8860B]/30 px-2 py-0.5 rounded-full font-bold">
                  Wisatawan
                </span>
              ) : (
                <span className="hidden sm:inline-block text-[10px] bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full font-bold">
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
            /* ============================================================ */
            /* 1. KONDISI BELUM LOGIN (GUEST):                              */
            /* HANYA: Jelajahi Wisata                                       */
            /* ============================================================ */
            <button
              onClick={() => setActiveScreen('explore')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeScreen === 'explore'
                  ? 'text-white bg-[#0F172A] shadow-xs'
                  : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
              }`}
            >
              Jelajahi Wisata
            </button>
          ) : isGuide ? (
            /* ============================================================ */
            /* 2. KONDISI PEMANDU (SUDAH LOGIN):                            */
            /* Dashboard Operasional, Chat Wisatawan, Guide Book PDF        */
            /* ============================================================ */
            <>
              <button
                onClick={() => setActiveScreen('guide-dashboard')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeScreen === 'guide-dashboard'
                    ? 'text-white bg-[#0F172A] shadow-xs'
                    : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#B8860B]" />
                <span>Dashboard Operasional & Booking</span>
              </button>

              <button
                onClick={() => setActiveScreen('direct-chat')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeScreen === 'direct-chat'
                    ? 'text-white bg-[#0F172A] shadow-xs'
                    : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat Wisatawan</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadGuideBook}
                className="text-xs font-bold text-[#0F172A] hover:text-[#B8860B] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#B8860B]/40 bg-white transition-all flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#B8860B]" />
                <span>Guide Book</span>
              </button>
            </>
          ) : (
            /* ============================================================ */
            /* 3. KONDISI WISATAWAN (SUDAH LOGIN):                          */
            /* Beranda (ke 'home'), Jelajahi, Riwayat Booking, Voucher      */
            /* ============================================================ */
            <>
              <button
                onClick={() => setActiveScreen('home')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'home'
                    ? 'text-white bg-[#0F172A] shadow-xs'
                    : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Beranda
              </button>

              <button
                onClick={() => setActiveScreen('explore')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'explore'
                    ? 'text-white bg-[#0F172A] shadow-xs'
                    : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Jelajahi Wisata
              </button>

              <button
                onClick={() => setActiveScreen('booking-detail')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'booking-detail'
                    ? 'text-white bg-[#0F172A] shadow-xs'
                    : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Riwayat Booking
              </button>

              <button
                onClick={() => setActiveScreen('voucher')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeScreen === 'voucher'
                    ? 'text-white bg-[#0F172A] shadow-xs'
                    : 'text-slate-700 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                Voucher Promo
              </button>
            </>
          )}
        </nav>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          
          {/* AI Trigger (Hanya tampil untuk user / penelusur) */}
          <button
            id="nav-ai-btn"
            onClick={() => toggleAiDrawer()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition-all text-xs font-bold shadow-2xs"
          >
            <MessageSquareText className="w-4 h-4 text-[#B8860B]" />
            <span className="hidden sm:inline">Tanya AI</span>
          </button>

          {/* GUEST: DAFTAR, JADI PEMANDU, & MASUK / LOGIN */}
          {isGuest ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveScreen('register')}
                className="text-xs font-bold text-[#0F172A] px-4 py-2 rounded-full border border-slate-300 hover:bg-slate-100 transition-colors hidden sm:block"
              >
                Daftar
              </button>

              <button
                id="btn-guide-register-nav"
                onClick={() => setActiveScreen('guide-register')}
                className="text-xs font-bold text-[#B8860B] px-4 py-2 rounded-full border border-[#B8860B]/40 bg-[#FFFFF0] hover:bg-[#B8860B]/10 transition-colors hidden sm:block"
              >
                Jadi Pemandu
              </button>

              <button
                id="btn-nav-login-right"
                onClick={() => setActiveScreen('login')}
                className="text-xs font-bold text-white px-5 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] shadow-sm transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk / Login</span>
              </button>
            </div>
          ) : (
            /* AUTHENTICATED USER (LOGGED IN WISATAWAN OR PEMANDU) */
            <div className="flex items-center gap-2.5">
              {/* Notifikasi Bell */}
              <button
                onClick={() => setActiveScreen('notifications')}
                className="p-2 rounded-full hover:bg-slate-100 text-[#0F172A] relative transition-colors"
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
                onClick={() => setActiveScreen(isGuide ? 'guide-dashboard' : 'profile')}
                className="flex items-center gap-2 cursor-pointer p-1.5 rounded-full hover:bg-slate-100 transition-all border border-slate-200"
                title={isGuide ? 'Buka Dashboard Pemandu' : 'Buka Profil'}
              >
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                  alt="Avatar"
                  className={`w-7 h-7 rounded-full object-cover border-2 ${
                    isGuide ? 'border-amber-400' : 'border-[#B8860B]'
                  }`}
                />
                <span className="hidden lg:inline text-xs font-extrabold text-[#0F172A] pr-1">
                  {currentUser?.name?.split(' ')[0]}
                </span>
              </div>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors"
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
  const { currentUser, activeScreen, setActiveScreen } = useAppStore();
  const isGuide = currentUser?.role === 'pemandu';
  const isGuest = !currentUser;

  // Di mobile bottom bar, jika guest, tampilkan tombol login/masuk dan jelajahi
  if (isGuest) {
    return (
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-6 py-2.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveScreen('welcome')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'welcome' ? 'text-[#B8860B]' : 'text-slate-500'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Beranda</span>
        </button>

        <button
          onClick={() => setActiveScreen('explore')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'explore' ? 'text-[#B8860B]' : 'text-slate-500'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Jelajahi</span>
        </button>

        <button
          onClick={() => setActiveScreen('login')}
          className="px-4 py-2 rounded-full bg-[#0F172A] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Masuk</span>
        </button>
      </nav>
    );
  }

  // Jika pemandu
  if (isGuide) {
    return (
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-6 py-2 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setActiveScreen('guide-dashboard')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'guide-dashboard' ? 'text-[#B8860B]' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setActiveScreen('direct-chat')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'direct-chat' ? 'text-[#B8860B]' : 'text-slate-500'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>Chat</span>
        </button>

        <button
          onClick={() => setActiveScreen('profile')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
            activeScreen === 'profile' ? 'text-[#B8860B]' : 'text-slate-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Profil</span>
        </button>
      </nav>
    );
  }

  // Jika wisatawan yang sudah login
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2 flex items-center justify-around shadow-lg">
      <button
        onClick={() => setActiveScreen('home')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
          activeScreen === 'home' ? 'text-[#B8860B]' : 'text-slate-500'
        }`}
      >
        <Home className="w-5 h-5" />
        <span>Beranda</span>
      </button>

      <button
        onClick={() => setActiveScreen('explore')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
          activeScreen === 'explore' ? 'text-[#B8860B]' : 'text-slate-500'
        }`}
      >
        <Compass className="w-5 h-5" />
        <span>Jelajahi</span>
      </button>

      <button
        onClick={() => setActiveScreen('booking-detail')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
          activeScreen === 'booking-detail' ? 'text-[#B8860B]' : 'text-slate-500'
        }`}
      >
        <Receipt className="w-5 h-5" />
        <span>Pesanan</span>
      </button>

      <button
        onClick={() => setActiveScreen('voucher')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
          activeScreen === 'voucher' ? 'text-[#B8860B]' : 'text-slate-500'
        }`}
      >
        <Gift className="w-5 h-5" />
        <span>Voucher</span>
      </button>

      <button
        onClick={() => setActiveScreen('profile')}
        className={`flex flex-col items-center gap-1 text-[10px] font-bold ${
          activeScreen === 'profile' ? 'text-[#B8860B]' : 'text-slate-500'
        }`}
      >
        <User className="w-5 h-5" />
        <span>Profil</span>
      </button>
    </nav>
  );
};

export const DesktopFooter: React.FC = () => {
  return null; // Mengikuti struktur footer terintegrasi di masing-masing page
};