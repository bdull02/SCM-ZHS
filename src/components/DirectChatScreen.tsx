import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { 
  ArrowLeft, Send, ShieldCheck, LifeBuoy, CheckCheck, 
  MapPin, Calendar, Clock, Ticket, AlertCircle 
} from 'lucide-react';

export const DirectChatScreen: React.FC = () => {
  const { 
    currentUser, 
    activeChatBookingId, 
    userBookings, 
    activeBooking, 
    directChatMessages, 
    sendDirectChatMessage, 
    setActiveScreen,
    darkMode
  } = useAppStore();

  const [inputMessage, setInputMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Identify targeted booking
  const booking = userBookings.find(b => b.id === activeChatBookingId) || activeBooking;
  const isGuideUser = currentUser?.role === 'pemandu';

  // Info of the person on the other end
  const partnerName = isGuideUser 
    ? `${booking.touristName || 'Wisatawan'} (Wisatawan)` 
    : `${booking.guide?.name || 'Pemandu ZHS'} (Pemandu)`;

  const partnerAvatar = isGuideUser
    ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
    : (booking.guide?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80');

  const partnerSubtitle = isGuideUser
    ? 'Wisatawan Terverifikasi • 3 Peserta'
    : 'Pemandu Resmi BNSP • Verified Badge';

  // Filter messages for this specific booking
  const currentMessages = directChatMessages.filter(
    m => m.bookingId === (booking.id || activeChatBookingId)
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentMessages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;
    sendDirectChatMessage(booking.id || activeChatBookingId, inputMessage.trim());
    setInputMessage('');
  };

  const handleQuickChip = (text: string) => {
    sendDirectChatMessage(booking.id || activeChatBookingId, text);
  };

  const touristQuickReplies = [
    'Halo kak, patokan titik kumpul di mana?',
    'Saya sudah tiba di lokasi meeting point.',
    'Apakah perlu bawa perlengkapan khusus?',
    'Bisa infokan estimasi waktu mulai tur?'
  ];

  const guideQuickReplies = [
    'Halo kak, saya sudah standby di titik kumpul ZHS.',
    'Semua tiket masuk & konsumsi UMKM sudah siap.',
    'Bisa infokan jika sudah mendekati lokasi ya.',
    'Silakan siapkan kode QR tiket untuk check-in.'
  ];

  const quickReplies = isGuideUser ? guideQuickReplies : touristQuickReplies;

  const handleBack = () => {
    if (isGuideUser) {
      setActiveScreen('guide-dashboard');
    } else {
      setActiveScreen('booking-detail');
    }
  };

  return (
    <div className={`min-h-[calc(100vh-64px)] flex flex-col justify-between transition-colors ${
      darkMode ? 'bg-[#0B1120] text-slate-100' : 'bg-[#f8fafc] text-slate-800'
    }`}>
      
      {/* TOP IN-CHAT HEADER BAR (sub-header below main Navbar) */}
      <header className={`sticky top-[53px] sm:top-[61px] z-20 border-b px-4 sm:px-8 py-3 transition-colors ${
        darkMode 
          ? 'bg-[#0F172A]/95 text-white border-slate-800 backdrop-blur-md shadow-md' 
          : 'bg-white/95 text-slate-800 border-slate-200 backdrop-blur-md shadow-2xs'
      }`}>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className={`p-2 -ml-2 rounded-xl transition-colors ${
                darkMode 
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800' 
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-100'
              }`}
              title="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="relative">
              <img
                src={partnerAvatar}
                alt={partnerName}
                className={`w-10 h-10 rounded-full object-cover border-2 ${
                  darkMode ? 'border-slate-700' : 'border-slate-200'
                }`}
              />
              <span className={`w-3 h-3 rounded-full bg-emerald-500 border-2 absolute bottom-0 right-0 ${
                darkMode ? 'border-[#0F172A]' : 'border-white'
              }`} />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <h2 className={`text-sm sm:text-base font-extrabold ${
                  darkMode ? 'text-white' : 'text-[#0F172A]'
                }`}>
                  {partnerName}
                </h2>
                {!isGuideUser && (
                  <span title="Terverifikasi BNSP">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  </span>
                )}
              </div>
              <p className={`text-[11px] font-medium ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}>
                {partnerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveScreen('admin-chat')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 border ${
                darkMode 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' 
                  : 'bg-slate-100 hover:bg-slate-200 text-[#0F172A] border-slate-200'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hubungi Admin</span>
            </button>
          </div>

        </div>
      </header>

      {/* SUB-BANNER: BOOKING TRIP CONTEXT */}
      <div className={`px-4 sm:px-8 py-2.5 text-xs shadow-inner transition-colors ${
        darkMode ? 'bg-[#0F172A] text-white border-b border-slate-800' : 'bg-[#19324d] text-white'
      }`}>
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-white/20 font-mono font-bold text-[11px]">
              {booking.id}
            </span>
            <span className="font-bold truncate max-w-xs sm:max-w-md">
              {booking.title}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-sky-200">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-amber-400" />
              <span className="truncate">{booking.meetingPoint || 'Meeting Point'}</span>
            </span>
            <span className="hidden sm:inline text-white/30">|</span>
            <span className="hidden sm:inline text-emerald-300 font-semibold">
              🔒 Escrow Protected
            </span>
          </div>
        </div>
      </div>

      {/* CHAT FEED CONTAINER */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 overflow-y-auto space-y-4">
        
        {/* Security / Escrow Info Badge */}
        <div className={`rounded-2xl p-3 text-center max-w-md mx-auto space-y-1 border ${
          darkMode 
            ? 'bg-sky-950/40 border-sky-800/80 text-sky-200' 
            : 'bg-sky-50 border-sky-200 text-sky-900'
        }`}>
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-sky-500">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Kanal Chat Resmi Terproteksi ZHS</span>
          </div>
          <p className={`text-[11px] leading-relaxed ${
            darkMode ? 'text-sky-300/80' : 'text-sky-700'
          }`}>
            Percakapan ini dipantau untuk menjamin keamanan perjalanan dan kepastian titik kumpul tur. Jangan bagikan informasi perbankan rahasia.
          </p>
        </div>

        {/* Messages */}
        {currentMessages.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs space-y-2">
            <div className="text-3xl">💬</div>
            <p className={`font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Belum ada percakapan untuk booking ini.
            </p>
            <p>Mulai sapa untuk koordinasi titik kumpul dan jadwal tur Anda.</p>
          </div>
        ) : (
          currentMessages.map((msg) => {
            const isMe = isGuideUser ? msg.senderRole === 'pemandu' : msg.senderRole === 'wisatawan';

            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {!isMe && (
                  <img
                    src={msg.senderAvatar || partnerAvatar}
                    alt={msg.senderName}
                    className={`w-8 h-8 rounded-full object-cover shrink-0 mt-1 border ${
                      darkMode ? 'border-slate-700' : 'border-slate-200'
                    }`}
                  />
                )}

                <div className={`max-w-[80%] sm:max-w-md space-y-1 ${isMe ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-2xs ${
                      isMe
                        ? darkMode 
                          ? 'bg-[#B8860B] text-white rounded-br-xs' 
                          : 'bg-[#0F172A] text-white rounded-br-xs'
                        : darkMode 
                          ? 'bg-[#1E293B] border border-slate-700 text-slate-100 rounded-bl-xs' 
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                    }`}
                  >
                    <p>{msg.text}</p>
                  </div>

                  <div className={`flex items-center gap-1.5 text-[10px] text-slate-400 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <span>{msg.timestamp}</span>
                    {isMe && <CheckCheck className="w-3.5 h-3.5 text-sky-500" />}
                  </div>
                </div>
              </div>
            );
          })
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* QUICK CHIP SUGGESTIONS */}
      <div className={`border-t px-4 sm:px-8 py-2 transition-colors ${
        darkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200/80'
      }`}>
        <div className="max-w-4xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <span className="text-[10px] uppercase font-bold text-slate-400 whitespace-nowrap">
            Respon Cepat:
          </span>
          {quickReplies.map((reply, idx) => (
            <button
              key={idx}
              onClick={() => handleQuickChip(reply)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors border ${
                darkMode 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
            >
              {reply}
            </button>
          ))}
        </div>
      </div>

      {/* CHAT INPUT FORM (Positioned neatly above mobile bottom nav) */}
      <footer className={`sticky bottom-[60px] md:bottom-0 border-t px-4 sm:px-8 py-3.5 transition-colors z-20 ${
        darkMode ? 'bg-[#0F172A] border-slate-800 shadow-lg' : 'bg-white border-slate-200 shadow-md'
      }`}>
        <form onSubmit={handleSend} className="max-w-4xl mx-auto flex items-center gap-2.5">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={
              isGuideUser
                ? 'Kirim pesan petunjuk atau konfirmasi ke wisatawan...'
                : 'Tanyakan titik kumpul atau kebutuhan tur ke pemandu...'
            }
            className={`flex-1 px-4 py-3 border rounded-full text-xs sm:text-sm transition-all shadow-inner ${
              darkMode 
                ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-[#B8860B] focus:bg-slate-900' 
                : 'bg-[#f8fafc] border-slate-300 text-slate-800 placeholder-slate-400 focus:border-[#0F172A] focus:bg-white'
            }`}
          />

          <button
            type="submit"
            disabled={!inputMessage.trim()}
            className={`p-3 rounded-full shadow-md active:scale-95 transition-all shrink-0 text-white ${
              darkMode 
                ? 'bg-[#B8860B] hover:bg-[#996F08] disabled:bg-slate-800 disabled:text-slate-600' 
                : 'bg-[#0F172A] hover:bg-[#1E293B] disabled:bg-slate-300'
            }`}
            title="Kirim Pesan"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </footer>

    </div>
  );
};
