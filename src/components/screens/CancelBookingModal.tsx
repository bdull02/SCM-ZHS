import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useLanguage } from '../../lib/i18n';
import { AlertTriangle, X, ShieldCheck } from 'lucide-react';

export const CancelBookingModal: React.FC = () => {
  const { isCancelModalOpen, toggleCancelModal, cancelActiveBooking, activeBooking } = useAppStore();
  const { tr } = useLanguage();

  if (!isCancelModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={() => toggleCancelModal(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Alert Icon */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-extrabold text-[#19324d]">
            {tr('Batalkan Pesanan?', 'Cancel Booking?')}
          </h3>
          <p className="text-xs text-slate-500">
            {tr('Apakah Anda yakin ingin membatalkan pesanan ini? Pengembalian dana mengikuti kebijakan resmi ZHS.', 'Are you sure you want to cancel this booking? Refunds follow official ZHS policy.')}
          </p>
        </div>

        {/* KEBIJAKAN PENGEMBALIAN DANA TABEL (exact as Figma Page 71) */}
        <div className="space-y-2 text-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            {tr('KEBIJAKAN PENGEMBALIAN DANA:', 'REFUND POLICY:')}
          </span>

          {/* H-3 or more */}
          <div className="p-3 bg-sky-50 border border-sky-300 rounded-xl flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white text-[9px] font-bold">{tr('Saat Ini', 'Current')}</span>
                <strong className="text-[#19324d]">{tr('H-3 atau lebih', 'D-3 or earlier')}</strong>
              </div>
              <span className="text-[11px] text-slate-500 block mt-0.5">{tr('Pembatalan sebelum 21 Nov 2025', 'Cancellation 3+ days before tour')}</span>
            </div>
            <span className="text-sm font-extrabold text-emerald-600">{tr('100% Pengembalian', '100% Refund')}</span>
          </div>

          {/* H-1 */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-slate-500">
            <div>
              <span className="font-semibold block">D-1</span>
              <span className="text-[10px]">{tr('1-2 hari sebelum tur', '1-2 days before tour')}</span>
            </div>
            <span className="font-bold text-amber-600">{tr('50% Pengembalian', '50% Refund')}</span>
          </div>

          {/* H-0 */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-slate-500">
            <div>
              <span className="font-semibold block">{tr('H-0 (Hari tur)', 'D-0 (Tour day)')}</span>
              <span className="text-[10px]">{tr('Pada hari pelaksanaan', 'On tour day')}</span>
            </div>
            <span className="font-bold text-red-500">{tr('0% (Hangus)', '0% (Non-refundable)')}</span>
          </div>
        </div>

        {/* DANA KEMBALI */}
        <div className="p-3.5 bg-slate-100 rounded-2xl flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">{tr('Dana kembali ke rekening asal:', 'Refund to original account:')}</span>
          <span className="text-base font-extrabold text-emerald-600">
            Rp {activeBooking.totalAmount.toLocaleString('id-ID')}
          </span>
        </div>

        {/* ACTIONS (exact as Figma Page 52 & 71) */}
        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={cancelActiveBooking}
            className="w-full py-3 bg-[#19324d] hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-md transition-colors"
          >
            {tr('Ya, Batalkan', 'Yes, Cancel')}
          </button>
          <button
            type="button"
            onClick={() => toggleCancelModal(false)}
            className="w-full py-2.5 text-slate-600 font-semibold text-xs hover:underline"
          >
            {tr('Tetap Simpan', 'Keep Booking')}
          </button>
        </div>

      </div>
    </div>
  );
};
