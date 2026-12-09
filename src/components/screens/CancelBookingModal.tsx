import React, { useEffect, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { useLanguage } from '../../lib/i18n';
import { calculateRefundBreakdown, getBusinessRules, loadBusinessRules } from '../../lib/businessRules';
import { AlertTriangle, X, ShieldCheck } from 'lucide-react';

export const CancelBookingModal: React.FC = () => {
  const { isCancelModalOpen, toggleCancelModal, cancelActiveBooking, activeBooking } = useAppStore();
  const { tr } = useLanguage();
  const [rulesTick, setRulesTick] = useState(0);

  useEffect(() => {
    if (isCancelModalOpen) {
      void loadBusinessRules().then(() => setRulesTick((t) => t + 1));
    }
  }, [isCancelModalOpen]);
  void rulesTick;

  if (!isCancelModalOpen) return null;

  const rules = getBusinessRules();
  const refund = calculateRefundBreakdown(activeBooking.date, activeBooking.totalAmount, activeBooking.status, rules);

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

          {/* Dynamic Refund Policy Rules from Admin Settings */}
          {refund.policiesSorted.map((p, idx) => {
            const lower = p.min_days_before;
            const upper = idx === 0 ? Infinity : refund.policiesSorted[idx - 1].min_days_before - 1;
            const isActiveRule = refund.isPaid && p.min_days_before === refund.activeMinDays;
            const title =
              upper === Infinity
                ? tr(`H-${lower} atau lebih`, `D-${lower} or earlier`)
                : lower === upper
                  ? lower === 0
                    ? tr('H-0 (Hari tur)', 'D-0 (Tour day)')
                    : `H-${lower} / D-${lower}`
                  : `H-${lower} – H-${upper}`;
            const sub =
              upper === Infinity
                ? tr(`${lower} hari atau lebih sebelum tur`, `${lower}+ days before tour`)
                : lower === upper
                  ? lower === 0
                    ? tr('Pada hari pelaksanaan', 'On tour day')
                    : tr(`${lower} hari sebelum tur`, `${lower} day(s) before tour`)
                  : tr(`${lower}-${upper} hari sebelum tur`, `${lower}-${upper} days before tour`);
            const pctColor =
              p.refund_percent >= 80
                ? 'text-emerald-600'
                : p.refund_percent > 0
                  ? 'text-amber-600'
                  : 'text-red-500';

            return (
              <div
                key={p.min_days_before}
                className={`p-3 rounded-xl flex items-center justify-between border ${
                  isActiveRule
                    ? 'bg-sky-50 border-sky-300'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    {isActiveRule && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white text-[9px] font-bold">
                        {tr('Berlaku', 'Applies')}
                      </span>
                    )}
                    <strong className={isActiveRule ? 'text-[#19324d]' : 'font-semibold'}>{title}</strong>
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-0.5">{sub}</span>
                </div>
                <span className={`font-extrabold ${isActiveRule ? 'text-sm' : 'text-xs'} ${pctColor}`}>
                  {p.refund_percent === 0
                    ? tr('0% (Hangus)', '0% (No refund)')
                    : `${p.refund_percent}% ${tr('Pengembalian', 'Refund')}`}
                </span>
              </div>
            );
          })}
        </div>

        {/* DANA KEMBALI */}
        <div className="p-3.5 bg-slate-100 rounded-2xl flex items-center justify-between text-xs">
          <div>
            <span className="font-bold text-slate-700 block">
              {tr('Estimasi dana kembali:', 'Estimated refund:')}
            </span>
            <span className="text-[10px] text-slate-500">
              {!refund.isPaid
                ? tr('Belum dibayar (tidak ada dana terpotong)', 'Unpaid (no funds deducted)')
                : `${refund.refundPercent}% ${tr('dari', 'of')} Rp ${activeBooking.totalAmount.toLocaleString('id-ID')}`}
            </span>
          </div>
          <span className="text-base font-extrabold text-emerald-600">
            Rp {refund.refundAmount.toLocaleString('id-ID')}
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
