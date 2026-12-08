import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useLanguage } from '../lib/i18n';
import { AVAILABLE_DESTINATIONS } from '../data/bookingExtras';
import { 
  Bot, X, Minus, Send, Sparkles, ShieldCheck, 
  ArrowRight, Check, RefreshCw
} from 'lucide-react';

export const AIChatbotWidget: React.FC = () => {
  const { 
    isAiDrawerOpen, 
    toggleAiDrawer, 
    chatMessages, 
    sendAiMessage, 
    isAiLoading,
    setActiveScreen,
    openDestination,
    activeScreen,
    escalateToAdmin
  } = useAppStore();

  const [inputText, setInputText] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const { tr } = useLanguage();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isAiDrawerOpen && !isMinimized) {
      scrollToBottom();
    }
  }, [chatMessages, isAiLoading, isAiDrawerOpen, isMinimized]);

  // Hide AI chatbot completely on welcome/landing screen as requested by user
  if (activeScreen === 'welcome') {
    return null;
  }

  // Floating trigger button when closed — ikon bulat Phoenix AI
  if (!isAiDrawerOpen) {
    return (
      <button
        onClick={() => toggleAiDrawer(true)}
        className="fixed bottom-[calc(72px+env(safe-area-inset-bottom,0px))] sm:bottom-8 right-3 z-40 w-11 h-11 bg-white hover:bg-amber-50 rounded-full shadow-lg flex items-center justify-center border-2 border-[#B8860B] hover:scale-110 active:scale-95 transition-all"
        title="Tanya Phoenix • Asisten AI ZHS"
      >
        <div className="relative w-full h-full">
          <img
            src="/phoenix-logo.png"
            alt="Phoenix AI"
            className="w-full h-full object-cover rounded-full"
          />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white absolute -top-0.5 -right-0.5 animate-ping" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white absolute -top-0.5 -right-0.5" />
        </div>
      </button>
    );
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isAiLoading) return;
    sendAiMessage(inputText.trim());
    setInputText('');
  };

  const quickChips = [
    { label: 'Rekomendasi Wisata Alam', q: 'Rekomendasi wisata alam tersembunyi di sekitar Purwakarta untuk keluarga 3 orang?' },
    { label: 'Sejarah Situ Buleud', q: 'Ceritakan sejarah dan asal-usul danau Situ Buleud Purwakarta' },
    { label: 'Sistem Escrow ZHS', q: 'Bagaimana cara kerja sistem pembayaran Escrow Dana Aman Terjaga di ZHS?' },
    { label: 'Kebijakan Refund', q: 'Bagaimana aturan refund jika saya membatalkan pesanan H-3 vs H-1?' },
    { label: 'Kuliner Khas', q: 'Apa saja kuliner khas dan oleh-oleh UMKM terbaik yang wajib dicoba di Purwakarta?' }
  ];

  return (
    <div className="fixed bottom-[calc(68px+env(safe-area-inset-bottom,0px))] sm:bottom-6 right-3 sm:right-4 z-50 flex flex-col items-end animate-in slide-in-from-bottom-4 duration-200">
      
      {/* CHAT WINDOW */}
      <div className={`w-[calc(100vw-24px)] max-w-[370px] sm:w-[400px] bg-white border border-slate-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
        isMinimized ? 'h-12' : 'h-[460px] sm:h-[560px] max-h-[72vh]'
      }`}>
        
        {/* Header Bar (Pages 74 & 75) */}
        <div className="p-3.5 bg-[#19324d] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white border-2 border-amber-400/80 flex items-center justify-center relative shrink-0">
              <img
                src="/phoenix-logo.png"
                alt="Phoenix AI"
                className="w-full h-full object-cover rounded-full"
              />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#19324d] absolute -bottom-0.5 -right-0.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-bold text-xs">Phoenix</span>
                <span className="text-[9px] bg-amber-400/20 text-amber-200 px-1.5 py-0.5 rounded font-mono font-bold">
                  AI ZHS
                </span>
              </div>
              <span className="text-[10px] text-cyan-200/80 flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{tr('Online • Asisten Wisata Cerdas', 'Online • Smart Travel Assistant')}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 text-slate-300">
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1 hover:text-white rounded"
              title="Minimize"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleAiDrawer(false)}
              className="p-1 hover:text-white rounded"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Disclaimer Bar */}
            <div className="px-3.5 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] text-slate-500 flex items-center justify-between shrink-0">
              <span className="flex items-center gap-1">
                <span>Didukung Google Gemini & Sistem Terpadu ZHS</span>
              </span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Respon Cerdas
              </span>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#f8fafc] text-xs">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`p-3.5 rounded-2xl max-w-[88%] leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#19324d] text-white rounded-tr-none shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                    }`}
                  >
                    <div className="space-y-1 leading-relaxed">
                      {msg.text.split('\n').map((line, lineIdx) => {
                        const cleaned = line.replace(/^#{1,6}\s*/, '');
                        const isHeading = /^#{1,6}\s+/.test(line);
                        const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
                        return (
                          <p key={lineIdx} className={isHeading ? 'font-extrabold text-[#19324d] pt-1' : ''}>
                            {parts.map((part, pIdx) =>
                              part.startsWith('**') && part.endsWith('**') ? (
                                <strong key={pIdx} className="font-bold text-[#19324d]">
                                  {part.slice(2, -2)}
                                </strong>
                              ) : (
                                <React.Fragment key={pIdx}>{part}</React.Fragment>
                              )
                            )}
                          </p>
                        );
                      })}
                    </div>

                    {/* Kartu Destinasi Interaktif dengan Foto & Link Langsung */}
                    {msg.sender === 'ai' && (() => {
                      const lower = msg.text.toLowerCase();
                      const matched = AVAILABLE_DESTINATIONS.filter(
                        (d) =>
                          lower.includes(d.title.toLowerCase()) ||
                          lower.includes(d.location.toLowerCase())
                      ).slice(0, 2);
                      const cards = matched.length > 0
                        ? matched
                        : msg.intent === 'rekomendasi'
                          ? AVAILABLE_DESTINATIONS.slice(0, 2)
                          : [];
                      if (cards.length === 0) return null;
                      return (
                        <div className="mt-3 space-y-2 pt-2 border-t border-slate-100">
                          {cards.map((dest) => (
                            <div key={dest.id} className="p-2 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2.5">
                              <img
                                src={dest.image}
                                alt={dest.title}
                                className="w-12 h-12 rounded-lg object-cover shrink-0 bg-slate-200"
                              />
                              <div className="flex-1 min-w-0">
                                <strong className="text-slate-800 text-[11px] block truncate">{dest.title}</strong>
                                <span className="text-[10px] text-slate-500 block truncate">
                                  {dest.location} • Rp {dest.unitPrice.toLocaleString('id-ID')}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  openDestination(dest.id);
                                  toggleAiDrawer(false);
                                }}
                                className="px-2.5 py-1.5 bg-[#19324d] hover:bg-[#122438] text-white rounded-lg font-bold text-[10px] shrink-0"
                              >
                                Lihat
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    {/* TIKET ESKALASI KE ADMIN (exact as Figma Page 79) */}
                    {msg.ticketId && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl space-y-2 text-slate-700">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-red-700 text-[11px]">
                            Tiket Bantuan {msg.ticketId}
                          </span>
                          <span className="text-[9px] bg-red-200 text-red-800 font-bold px-1.5 py-0.2 rounded">
                            DITERIMA
                          </span>
                        </div>
                        <p className="text-[10px] leading-snug">
                          {(() => {
                            const h = parseInt(
                              new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }).format(new Date()),
                              10
                            );
                            return h < 8 || h >= 22
                              ? 'Ringkasan pertanyaan Anda sudah dikirim ke Admin. Saat ini di luar jam operasional (08.00–22.00 WIB); pesan akan dibalas mulai pukul 08.00 WIB.'
                              : 'Ringkasan pertanyaan Anda sudah dikirim ke Admin. Jam operasional 08.00–22.00 WIB. Estimasi balasan < 5 menit.';
                          })()}
                        </p>
                        <button
                          onClick={() => setActiveScreen('admin-chat')}
                          className="w-full py-1.5 bg-[#19324d] hover:bg-[#122438] text-white font-bold text-[10px] rounded-lg shadow-sm flex items-center justify-center gap-1"
                        >
                          <span>Lanjut Chat ke Admin</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Opsi Jawaban Tidak Membantu -> Eskalasi langsung ke Admin */}
                    {msg.sender === 'ai' && !msg.ticketId && msg.id !== 'm-welcome' && (
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400">Butuh bantuan langsung?</span>
                        <button
                          type="button"
                          onClick={() => void escalateToAdmin()}
                          className="text-[10px] font-bold text-purple-700 hover:text-purple-900 hover:underline flex items-center gap-1"
                        >
                          <span>Jawaban tidak membantu • Hubungi Admin →</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
                </div>
              ))}

              {/* Typing / Loading indicator */}
              {isAiLoading && (
                <div className="flex flex-col items-start animate-in fade-in">
                  <div className="p-3 bg-white border border-slate-200 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2 text-slate-600">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                    <span className="text-[11px] font-medium">Phoenix sedang berpikir...</span>
                    <div className="flex gap-1 ml-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips (exact as Figma Page 75) */}
            <div className="p-2 bg-slate-100 border-t border-slate-200 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickChips.map((chip, i) => (
                <button
                  key={i}
                  onClick={() => sendAiMessage(chip.q)}
                  disabled={isAiLoading}
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded-full text-[10px] font-semibold text-slate-700 whitespace-nowrap shadow-2xs transition-colors disabled:opacity-50 active:scale-95"
                >
                  {chip.label}
                </button>
              ))}
              <button
                onClick={() => void escalateToAdmin()}
                className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 border border-purple-300 rounded-full text-[10px] font-semibold text-purple-700 whitespace-nowrap active:scale-95"
              >
                👤 Hubungi Admin
              </button>
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={tr('Tanyakan apa saja seputar wisata, kuliner, tips perjalanan...', 'Ask anything about tours, culinary, travel tips...')}
                disabled={isAiLoading}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#19324d] disabled:opacity-60"
              />
              <button
                type="submit"
                className="p-2 bg-[#19324d] hover:bg-[#122438] text-white rounded-xl shadow active:scale-95 disabled:opacity-50 transition-all"
                disabled={!inputText.trim() || isAiLoading}
              >
                {isAiLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </>
        )}

      </div>
    </div>
  );
};
