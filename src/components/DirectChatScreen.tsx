import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { 
  Send, ShieldCheck, LifeBuoy, CheckCheck, 
  MapPin, Calendar, Clock, Ticket, AlertCircle,
  Search, MessageSquare, ChevronRight, User, Phone,
  Sparkles, Check, ArrowLeft
} from 'lucide-react';

interface ChatConversationItem {
  id: string;
  partnerName: string;
  partnerAvatar: string;
  partnerSubtitle: string;
  partnerRole: 'wisatawan' | 'pemandu';
  tourTitle: string;
  tourDate: string;
  meetingPoint: string;
  statusText: string;
  lastMessage: string;
  timestamp: string;
  unreadCount?: number;
}

export const DirectChatScreen: React.FC = () => {
  const { 
    currentUser, 
    activeChatBookingId, 
    setActiveChatBookingId,
    userBookings, 
    activeBooking, 
    directChatMessages, 
    sendDirectChatMessage, 
    setActiveScreen,
    darkMode
  } = useAppStore();

  const [inputMessage, setInputMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isGuideUser = currentUser?.role === 'pemandu';

  // Seed / Fallback demo conversations so the chat is never empty and always responsive
  const demoConversations: ChatConversationItem[] = isGuideUser
    ? [
        {
          id: 'BK-ZHS-001',
          partnerName: 'Faiz Ramadhan',
          partnerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
          partnerSubtitle: 'Wisatawan Terverifikasi • 3 Peserta',
          partnerRole: 'wisatawan',
          tourTitle: 'Eksplorasi Situ Buleud & Air Mancur Sri Baduga',
          tourDate: 'Hari Ini, 09:00 WIB',
          meetingPoint: 'Gazebo Heritage ZHS, Gerbang Barat',
          statusText: 'Tur Berjalan',
          lastMessage: 'Siap Kang, saya bersama 2 teman sedang jalan ke arah situ...',
          timestamp: '08:35 WIB',
          unreadCount: 0
        },
        {
          id: 'BK-ZHS-002',
          partnerName: 'Siti Rahmawati',
          partnerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
          partnerSubtitle: 'Wisatawan Terverifikasi • 2 Peserta',
          partnerRole: 'wisatawan',
          tourTitle: 'Curug Tilu & Hamparan Teh Ciater',
          tourDate: 'Besok, 08:30 WIB',
          meetingPoint: 'Rest Area KM 72 Tol Cipularang',
          statusText: 'Terkonfirmasi',
          lastMessage: 'Halo kang, apakah di Curug Tilu perlu bawa pakaian ganti ekstra?',
          timestamp: 'Kemarin',
          unreadCount: 1
        },
        {
          id: 'BK-ZHS-003',
          partnerName: 'Budi Santoso',
          partnerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
          partnerSubtitle: 'Wisatawan Terverifikasi • 4 Peserta',
          partnerRole: 'wisatawan',
          tourTitle: 'Desa Wisata Pasir Langlang Panyawangan',
          tourDate: '1 Des 2026',
          meetingPoint: 'Pusat Informasi Wisata Pasir Langlang',
          statusText: 'Booking Masuk',
          lastMessage: 'Terima kasih Kang Asep, sampai jumpa hari Minggu nanti!',
          timestamp: '27 Nov',
          unreadCount: 0
        }
      ]
    : [
        {
          id: 'BK-ZHS-001',
          partnerName: 'Kang Asep Somantri, S.Pd',
          partnerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
          partnerSubtitle: 'Mitra Pemandu BNSP #ID-BNSP-889 • Rating 4.95',
          partnerRole: 'pemandu',
          tourTitle: 'Eksplorasi Situ Buleud & Air Mancur Sri Baduga',
          tourDate: 'Hari Ini, 09:00 WIB',
          meetingPoint: 'Gazebo Heritage ZHS, Gerbang Barat',
          statusText: 'Pemandu Standby',
          lastMessage: 'Sampurasun Kang Faiz! Kita kumpul di Gazebo Heritage ZHS ya...',
          timestamp: '08:32 WIB',
          unreadCount: 0
        }
      ];

  // Merge real bookings from userBookings if available
  const activeConversationList: ChatConversationItem[] = [
    ...userBookings.map((b) => ({
      id: b.id,
      partnerName: isGuideUser 
        ? (b.touristName && b.touristName !== 'Wisatawan' ? b.touristName : 'Faiz Ramadhan')
        : (b.guide?.name || 'Kang Asep Somantri, S.Pd'),
      partnerAvatar: isGuideUser 
        ? (b.touristAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80')
        : (b.guide?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'),
      partnerSubtitle: isGuideUser 
        ? `${b.participants || 3} Peserta • Wisatawan Terverifikasi`
        : 'Mitra Pemandu BNSP #ID-BNSP-889',
      partnerRole: (isGuideUser ? 'wisatawan' : 'pemandu') as 'wisatawan' | 'pemandu',
      tourTitle: b.title || 'Tur Budaya & Alam Zamzam',
      tourDate: b.date || 'Hari Ini',
      meetingPoint: b.meetingPoint || 'Gazebo Heritage ZHS',
      statusText: b.status === 'in_tour' ? 'Tur Berjalan' : b.status === 'completed' ? 'Selesai' : 'Terkonfirmasi',
      lastMessage: 'Percakapan koordinasi aktif untuk booking ini',
      timestamp: 'Aktif'
    })),
    ...demoConversations.filter(d => !userBookings.some(b => b.id === d.id))
  ];

  // Selected conversation ID
  const selectedBookingId = activeChatBookingId || activeConversationList[0]?.id || 'BK-ZHS-001';
  const selectedConversation = activeConversationList.find(c => c.id === selectedBookingId) || activeConversationList[0];

  // Filter messages for currently selected booking ID
  const currentMessages = directChatMessages.filter(
    m => m.bookingId === selectedBookingId || (!m.bookingId && selectedBookingId === 'BK-ZHS-001')
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentMessages.length, selectedBookingId]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;
    sendDirectChatMessage(selectedBookingId, inputMessage.trim());
    setInputMessage('');
  };

  const handleQuickChip = (text: string) => {
    sendDirectChatMessage(selectedBookingId, text);
  };

  const touristQuickReplies = [
    'Halo kak, patokan titik kumpul di sebelah mana?',
    'Saya sudah tiba di lokasi meeting point.',
    'Apakah perlu bawa perlengkapan atau baju ganti?',
    'Bisa infokan estimasi waktu mulai tur hari ini?'
  ];

  const guideQuickReplies = [
    'Sampurasun kak, saya sudah standby di titik kumpul ZHS.',
    'Semua tiket masuk & konsumsi UMKM lokal sudah disiapkan.',
    'Bisa infokan jika sudah mendekati lokasi ya.',
    'Silakan siapkan kode QR tiket untuk check-in santai.'
  ];

  const quickReplies = isGuideUser ? guideQuickReplies : touristQuickReplies;

  // Filtered conversation list by search query
  const filteredConversations = activeConversationList.filter(c => 
    c.partnerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.tourTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`min-h-[calc(100vh-64px)] py-4 sm:py-6 px-3 sm:px-6 transition-colors ${
      darkMode ? 'bg-[#0E1A2B] text-slate-100' : 'bg-[#F2F4F7] text-[#2B2B2B]'
    }`}>
      
      {/* MAIN CHAT HUB CONTAINER */}
      <div className="max-w-6xl mx-auto h-[calc(100vh-100px)] min-h-[580px] max-h-[820px] bg-white dark:bg-[#111C2E] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        
        {/* =========================================================================
            LEFT COLUMN: INBOX & CONVERSATION LIST (Desktop permanent, Mobile switchable)
            ========================================================================= */}
        <aside className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 lg:w-96 flex-col border-r border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0E1A2B]/70 shrink-0 h-full`}>
          
          {/* Inbox Header */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#1F3A5F] text-white flex items-center justify-center shadow-xs">
                  <MessageSquare className="w-4 h-4 text-[#F5B97A]" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[#2B2B2B] dark:text-white">
                    {isGuideUser ? 'Pesan Wisatawan' : 'Chat Pemandu Tur'}
                  </h2>
                  <span className="text-[10px] text-[#7A818C] block -mt-0.5">
                    {filteredConversations.length} Kontak Terhubung
                  </span>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-950/60 text-[#2F6B3A] border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2F6B3A] animate-pulse" />
                <span>Live Escrow</span>
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7A818C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau kode reservasi..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#2B2B2B] dark:text-white placeholder-[#7A818C] focus:outline-hidden focus:border-[#1F3A5F] transition-colors"
              />
            </div>
          </div>

          {/* Conversation List Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-2 space-y-1">
            {filteredConversations.map((conv) => {
              const isSelected = conv.id === selectedBookingId;
              return (
                <button
                  key={conv.id}
                  onClick={() => {
                    setActiveChatBookingId(conv.id);
                    setMobileShowChat(true);
                  }}
                  className={`w-full p-3 rounded-2xl text-left transition-all flex items-start gap-3 cursor-pointer group ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={conv.partnerAvatar}
                      alt={conv.partnerName}
                      className={`w-11 h-11 rounded-2xl object-cover border ${
                        isSelected ? 'border-[#1F3A5F]' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                    <span className="w-3 h-3 rounded-full bg-[#2F6B3A] border-2 border-white dark:border-slate-900 absolute -bottom-0.5 -right-0.5" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-black truncate ${
                        isSelected ? 'text-[#1F3A5F] dark:text-[#F5B97A]' : 'text-[#2B2B2B] dark:text-white'
                      }`}>
                        {conv.partnerName}
                      </span>
                      <span className="text-[10px] text-[#7A818C] shrink-0 font-medium">
                        {conv.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 bg-slate-200/80 dark:bg-slate-700 text-[#1F3A5F] dark:text-sky-300 rounded">
                        {conv.id}
                      </span>
                      <span className="text-[10px] text-[#7A818C] truncate">
                        {conv.tourTitle}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#7A818C] dark:text-slate-400 line-clamp-1">
                      {conv.lastMessage}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Escrow Help Footer on Sidebar */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-[11px] text-[#7A818C] flex items-center justify-between">
            <span className="flex items-center gap-1 font-semibold text-[#1F3A5F] dark:text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2F6B3A]" />
              ZHS Escrow Guard
            </span>
            <button
              onClick={() => setActiveScreen('admin-chat')}
              className="text-[#1F3A5F] dark:text-[#F5B97A] font-bold hover:underline flex items-center gap-0.5"
            >
              <span>Bantuan</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </aside>

        {/* =========================================================================
            RIGHT COLUMN: ACTIVE CHAT CONVERSATION WINDOW
            ========================================================================= */}
        <main className={`${
          !mobileShowChat ? 'hidden md:flex' : 'flex'
        } flex-1 flex-col h-full bg-white dark:bg-[#111C2E] min-w-0 relative`}>
          
          {/* Active Chat Top Header */}
          <header className="px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              
              {/* Mobile Back to List Button */}
              <button
                onClick={() => setMobileShowChat(false)}
                className="md:hidden p-1.5 -ml-1 rounded-xl text-[#7A818C] hover:text-[#1F3A5F] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Lihat Daftar Kontak"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="relative shrink-0">
                <img
                  src={selectedConversation.partnerAvatar}
                  alt={selectedConversation.partnerName}
                  className="w-10 h-10 rounded-2xl object-cover border-2 border-slate-200 dark:border-slate-700 shadow-2xs"
                />
                <span className="w-3 h-3 rounded-full bg-[#2F6B3A] border-2 border-white dark:border-slate-900 absolute -bottom-0.5 -right-0.5" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-black text-[#2B2B2B] dark:text-white truncate">
                    {selectedConversation.partnerName}
                  </h3>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 dark:bg-sky-950/60 text-[#1F3A5F] dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                    <ShieldCheck className="w-3 h-3 text-[#2F6B3A]" />
                    <span>Terverifikasi</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[#7A818C] truncate">
                  <span className="font-mono font-bold text-[#1F3A5F] dark:text-[#F5B97A]">
                    {selectedConversation.id}
                  </span>
                  <span>•</span>
                  <span className="truncate">{selectedConversation.tourTitle}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions Right */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setActiveScreen('admin-chat')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F2F4F7] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#1F3A5F] dark:text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Hubungi Admin ZHS"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-[#E0A93A]" />
                <span className="hidden sm:inline">Hubungi Admin</span>
              </button>
            </div>
          </header>

          {/* Sub-Banner: Meeting Point & Escrow Security Context */}
          <div className="px-4 sm:px-6 py-2 bg-gradient-to-r from-sky-50/80 via-blue-50/60 to-emerald-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 border-b border-slate-200/80 dark:border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] text-[#1F3A5F] dark:text-slate-300 font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#E0A93A] shrink-0" />
              <span>Titik Kumpul: <strong>{selectedConversation.meetingPoint}</strong></span>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] text-[#2F6B3A] dark:text-emerald-400 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Dana Reservasi Terlindungi Escrow ZHS</span>
            </div>
          </div>

          {/* Chat Message Scroll Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/40 dark:bg-[#0E1A2B]/40">
            
            {/* Friendly Security Reminder Card */}
            <div className="max-w-md mx-auto p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-2xs">
              <span className="text-[11px] font-bold text-[#1F3A5F] dark:text-[#F5B97A] block">
                🔒 Kanal Resmi Terproteksi ZHS
              </span>
              <p className="text-[10px] text-[#7A818C] leading-relaxed">
                Semua koordinasi meeting point dan rute aman dicatat untuk kenyamanan kedua pihak. Jangan bagikan PIN perbankan atau transfer di luar sistem.
              </p>
            </div>

            {/* Date divider */}
            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              <span className="text-[10px] font-bold text-[#7A818C] uppercase tracking-wider px-2">
                Hari Ini
              </span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            </div>

            {/* Messages rendering */}
            {currentMessages.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-2xl mx-auto shadow-2xs">
                  💬
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#2B2B2B] dark:text-white">
                    Mulai Percakapan Koordinasi
                  </h4>
                  <p className="text-xs text-[#7A818C] max-w-xs mx-auto mt-1">
                    Sapa {selectedConversation.partnerName} untuk memastikan jadwal, meeting point, atau konfirmasi kedatangan.
                  </p>
                </div>
              </div>
            ) : (
              currentMessages.map((msg) => {
                const isMe = isGuideUser ? msg.senderRole === 'pemandu' : msg.senderRole === 'wisatawan';

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMe && (
                      <img
                        src={msg.senderAvatar || selectedConversation.partnerAvatar}
                        alt={msg.senderName}
                        className="w-7 h-7 rounded-full object-cover shrink-0 mb-1 border border-slate-200 dark:border-slate-700"
                      />
                    )}

                    <div className={`max-w-[85%] sm:max-w-md space-y-1 ${isMe ? 'items-end' : 'items-start'}`}>
                      {!isMe && (
                        <span className="text-[10px] font-bold text-[#7A818C] pl-1 block">
                          {msg.senderName}
                        </span>
                      )}

                      <div
                        className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                          isMe
                            ? 'bg-[#1F3A5F] text-white rounded-br-xs'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#2B2B2B] dark:text-white rounded-bl-xs'
                        }`}
                      >
                        <p>{msg.text}</p>
                      </div>

                      <div className={`flex items-center gap-1.5 text-[10px] text-[#7A818C] px-1 ${
                        isMe ? 'justify-end' : 'justify-start'
                      }`}>
                        <span>{msg.timestamp}</span>
                        {isMe && <CheckCheck className="w-3.5 h-3.5 text-[#F5B97A]" />}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Reply Chips Bar */}
          <div className="border-t border-slate-200/90 dark:border-slate-800 px-4 py-2 bg-white dark:bg-[#111C2E] shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              <span className="text-[10px] uppercase font-bold text-[#7A818C] whitespace-nowrap shrink-0">
                Respon Cepat:
              </span>
              {quickReplies.map((reply, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickChip(reply)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap bg-[#F2F4F7] hover:bg-[#1F3A5F] hover:text-white dark:bg-slate-800 dark:hover:bg-[#1F3A5F] text-[#2B2B2B] dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Message Input Bar */}
          <footer className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shrink-0">
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  isGuideUser
                    ? `Kirim pesan koordinasi ke ${selectedConversation.partnerName}...`
                    : `Tanyakan titik kumpul atau kebutuhan tur ke pemandu...`
                }
                className="flex-1 px-4 py-3 rounded-2xl bg-[#F2F4F7] dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-[#2B2B2B] dark:text-white placeholder-[#7A818C] focus:outline-hidden focus:border-[#1F3A5F] focus:bg-white dark:focus:bg-slate-900 transition-all shadow-inner"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim()}
                className="p-3 rounded-2xl bg-[#1F3A5F] hover:bg-[#162B46] disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 transition-all shadow-md active:scale-95 cursor-pointer shrink-0"
                title="Kirim Pesan"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </footer>

        </main>

      </div>

    </div>
  );
};
