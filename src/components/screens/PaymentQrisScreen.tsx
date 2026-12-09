import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useLanguage } from '../../lib/i18n';
import { 
  ArrowLeft, QrCode, ShieldCheck, Clock, Download, Copy,
  CheckCircle2, CreditCard, AlertCircle 
} from 'lucide-react';

/** QRIS statis merchant untuk demo (public/qris-demo.jpg). Nominal TIDAK tertanam di kode, pembayar mengetik sendiri. */
const STATIC_QRIS_SRC = '/qris-demo.jpg';

export const PaymentQrisScreen: React.FC = () => {
  const { activeBooking, paymentInfo, processPaymentSuccess, demoPayCurrent, expirePendingBooking, setActiveScreen } = useAppStore();
  const { tr } = useLanguage();
  // Simpan gambar QR; jika peramban memblokir unduhan lintas-situs, buka gambarnya di tab baru
  const useStatic = Boolean(paymentInfo?.demo && !paymentInfo?.qrUrl && !paymentInfo?.vaNumber);
  const [copied, setCopied] = useState(false);
  const copyAmount = async () => {
    try { await navigator.clipboard.writeText(String(activeBooking.totalAmount)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* diabaikan */ }
  };
  const handleSaveQr = async () => {
    const url = useStatic ? STATIC_QRIS_SRC : paymentInfo?.qrUrl;
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `QRIS-${activeBooking.id}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      window.open(url, '_blank', 'noopener');
    }
  };
  const [seconds, setSeconds] = useState(() => {
    const expIso = paymentInfo?.expiresAt || activeBooking.paymentExpiresAt;
    const exp = expIso ? Math.floor((new Date(expIso).getTime() - Date.now()) / 1000) : 3600;
    return Math.max(0, Math.min(exp, 24 * 3600));
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (seconds === 0 && activeBooking.status === 'pending_payment') {
      expirePendingBooking(activeBooking.id);
    }
  }, [seconds, activeBooking.id, activeBooking.status, expirePendingBooking]);

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')} : ${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 pb-[190px] md:pb-32">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        
        {/* Header bar */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <button
            onClick={() => setActiveScreen('booking-confirm')}
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#19324d] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{tr('Kembali', 'Back')}</span>
          </button>

          <h1 className="text-base sm:text-lg font-black text-[#19324d]">
            {tr('Pembayaran QRIS', 'QRIS Payment')}
          </h1>

          <div className="w-8" />
        </div>
        
        {/* TOTAL PEMBAYARAN & COUNTDOWN (exact as Figma Page 42 & 62) */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 text-center space-y-3 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            {tr('TOTAL PEMBAYARAN', 'TOTAL PAYMENT')}
          </span>
          <div className="text-3xl sm:text-4xl font-black text-[#19324d]">
            Rp {activeBooking.totalAmount.toLocaleString('id-ID')}
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold">
            <Clock className="w-4 h-4 text-sky-600 animate-spin" />
            <span>{tr('SELESAIKAN DALAM', 'COMPLETE WITHIN')} <strong className="text-[#19324d] ml-1">{formatTimer(seconds)}</strong></span>
          </div>
        </div>

        {/* QR CODE BOX (exact as Figma Page 42 & 45) */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-sm max-w-md mx-auto">
          {useStatic ? (
            <div className="space-y-3">
              <img src={STATIC_QRIS_SRC} alt="QRIS merchant ZHS" className="w-full max-w-[300px] mx-auto rounded-2xl border border-slate-300 shadow-sm" />
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-left space-y-2">
                <p className="text-xs text-amber-900 font-semibold">
                  {tr(
                    'QRIS ini statis: nominal tidak terisi otomatis. Ketik nominal tepat',
                    'This QRIS is static: the amount is not auto-filled. Enter the exact amount'
                  )}
                  <strong> Rp {activeBooking.totalAmount.toLocaleString('id-ID')}</strong> {tr('saat membayar.', 'when paying.')}
                </p>
                <button type="button" onClick={() => void copyAmount()} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#19324d] underline">
                  <Copy className="w-3.5 h-3.5" /> {copied ? tr('Nominal tersalin', 'Amount copied') : tr('Salin nominal', 'Copy amount')}
                </button>
              </div>
            </div>
          ) : (
          <div className="relative p-6 bg-slate-50 border border-slate-200 rounded-3xl w-64 h-64 mx-auto flex flex-col items-center justify-center shadow-inner">
            {paymentInfo?.qrUrl ? (
              <img src={paymentInfo.qrUrl} alt="QRIS pembayaran" className="w-48 h-48 object-contain" />
            ) : paymentInfo?.vaNumber ? (
              <div className="text-center">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest">Virtual Account</span>
                <div className="text-xl font-black text-[#19324d] tracking-wider mt-1">{paymentInfo.vaNumber}</div>
              </div>
            ) : (
              paymentInfo?.demo ? (
                <div className="w-48 h-48 flex flex-col items-center justify-center text-center gap-2">
                  <QrCode className="w-20 h-20 text-slate-300" />
                  <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">{tr('Mode Uji Coba', 'Test Mode')}</span>
                  <span className="text-[10px] text-slate-400">{tr('Tekan tombol di bawah untuk menyimulasikan pembayaran', 'Press the button below to simulate payment')}</span>
                </div>
              ) : (
                <QrCode className="w-48 h-48 text-slate-300" />
              )
            )}
            <span className="text-[10px] font-mono text-slate-400 mt-1 uppercase tracking-widest">
              {paymentInfo?.vaNumber ? paymentInfo.method : 'QRIS NASIONAL ID'}
            </span>
          </div>
          )}

          <span className="text-xs font-bold text-[#19324d] block">
            {tr('SCAN QRIS UNTUK MEMBAYAR', 'SCAN QRIS TO PAY')}
          </span>

          <button
            type="button"
            disabled={!useStatic && !paymentInfo?.qrUrl}
            onClick={() => void handleSaveQr()}
            className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold underline disabled:opacity-40 disabled:no-underline"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tr('Simpan ke Galeri', 'Save to Gallery')}</span>
          </button>
        </div>

        {/* 3-STEP PANDUAN (exact as Figma Page 42 & 62) */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-3 text-xs shadow-sm">
          <h4 className="font-bold text-[#19324d] text-sm mb-1">
            {tr('Panduan Pembayaran:', 'Payment Guide:')}
          </h4>
          <ol className="space-y-2 text-slate-600 pl-4 list-decimal leading-relaxed">
            <li>{tr('Buka aplikasi e-wallet (GoPay, OVO, Dana) atau mobile banking pilihan Anda.', 'Open your preferred e-wallet (GoPay, OVO, Dana) or mobile banking app.')}</li>
            <li>{tr('Pilih fitur', 'Select the')} <strong>{tr('Scan / Bayar', 'Scan / Pay')}</strong> {tr('dan arahkan kamera ke kode QR di atas.', 'feature and point your camera at the QR code above.')}</li>
            <li>{tr('Periksa nominal', 'Verify the amount')} <strong>Rp {activeBooking.totalAmount.toLocaleString('id-ID')}</strong>, {tr('masukkan PIN dan selesaikan transaksi.', 'enter your PIN and complete the transaction.')}</li>
          </ol>
        </div>

        {/* DANA AMAN TERJAGA & LEGALITAS (exact as Figma Page 42) */}
        <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl flex items-start gap-3 text-xs text-sky-900">
          <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="block">{tr('Dana Anda aman bersama kami (Sistem Escrow)', 'Your funds are safe with us (Escrow System)')}</strong>
            <p className="text-[11px] text-sky-800 leading-snug">
              {tr(
                'Pembayaran akan diteruskan ke penyedia jasa (pemandu) setelah Anda mengonfirmasi kedatangan dan tur berhasil terlaksana.',
                'Payment will be released to the service provider (guide) after you confirm arrival and the tour is successfully completed.'
              )}
            </p>
            <span className="text-[10px] text-slate-400 block pt-1">
              {tr('Berlisensi & Diawasi Bank Indonesia • © 2024 Tourism Marketplace', 'Licensed & Supervised by Bank Indonesia • © 2024 Tourism Marketplace')}
            </span>
          </div>
        </div>

      </div>

      {/* STICKY BOTTOM BUTTON */}
      <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom,0px))] md:bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 sm:px-6 py-3 z-[60] shadow-lg">
        <div className="max-w-2xl mx-auto space-y-2">
          {paymentInfo?.demo && (
            <p className="text-center text-[11px] text-amber-700 font-semibold">
              {tr('MODE UJI: pembayaran hanya disimulasikan, tidak ada uang yang dipindahkan.', 'TEST MODE: payment is simulated only, no real money is transferred.')}
            </p>
          )}
          <button
            onClick={() => void (paymentInfo?.demo ? demoPayCurrent() : processPaymentSuccess())}
            className="w-full py-3.5 bg-[#19324d] hover:bg-[#122438] text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-full shadow-md active:scale-98 transition-all flex items-center justify-center gap-2"
          >
            <span>{paymentInfo?.demo ? tr('SIMULASIKAN PEMBAYARAN BERHASIL', 'SIMULATE PAYMENT SUCCESS') : tr('SAYA SUDAH BAYAR · CEK STATUS', 'I HAVE PAID · CHECK STATUS')}</span>
          </button>
        </div>
      </div>

    </div>
  );
};
