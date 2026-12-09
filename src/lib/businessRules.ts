import { supabase, isSupabaseConfigured } from './supabase';

export interface BusinessSettings {
  platform_fee_percent: number;
  extra_guide_fee: number;
  pax_per_guide: number;
  guide_confirm_hours: number;
  payment_mode: 'midtrans' | 'demo';
}

export interface PricingTier {
  min_pax: number;
  discount_percent: number;
  label: string;
}

export interface RefundPolicy {
  min_days_before: number;
  refund_percent: number;
}

export interface BusinessRules {
  settings: BusinessSettings;
  tiers: PricingTier[];
  policies: RefundPolicy[];
}

export const DEFAULT_BUSINESS_RULES: BusinessRules = {
  settings: {
    platform_fee_percent: 10,
    extra_guide_fee: 150000,
    pax_per_guide: 10,
    guide_confirm_hours: 24,
    payment_mode: 'midtrans'
  },
  tiers: [
    { min_pax: 1, discount_percent: 0, label: 'Tarif Reguler (1-3 Pax)' },
    { min_pax: 4, discount_percent: 10, label: 'Grup Sedang / Keluarga (4-9 Pax)' },
    { min_pax: 10, discount_percent: 20, label: 'Paket Rombongan Besar (10-19 Pax)' },
    { min_pax: 20, discount_percent: 30, label: 'Grup Super Rombongan (20+ Pax)' }
  ],
  policies: [
    { min_days_before: 3, refund_percent: 100 },
    { min_days_before: 1, refund_percent: 50 },
    { min_days_before: 0, refund_percent: 0 }
  ]
};

const STORAGE_KEY = 'zhs_business_rules_v1';
let cachedRules: BusinessRules | null = null;

function normalizeRules(raw: Partial<BusinessRules> | null | undefined): BusinessRules {
  const s = raw?.settings;
  const tiers = Array.isArray(raw?.tiers) && raw.tiers.length > 0
    ? [...raw.tiers]
        .map((t) => ({
          min_pax: Math.max(1, Number(t.min_pax) || 1),
          discount_percent: Math.min(90, Math.max(0, Number(t.discount_percent) || 0)),
          label: String(t.label || '')
        }))
        .sort((a, b) => a.min_pax - b.min_pax)
    : DEFAULT_BUSINESS_RULES.tiers;

  const policies = Array.isArray(raw?.policies) && raw.policies.length > 0
    ? [...raw.policies]
        .map((p) => ({
          min_days_before: Math.max(0, Number(p.min_days_before) || 0),
          refund_percent: Math.min(100, Math.max(0, Number(p.refund_percent) || 0))
        }))
        .sort((a, b) => b.min_days_before - a.min_days_before)
    : DEFAULT_BUSINESS_RULES.policies;

  return {
    settings: {
      platform_fee_percent: Math.min(50, Math.max(0, Number(s?.platform_fee_percent ?? DEFAULT_BUSINESS_RULES.settings.platform_fee_percent))),
      extra_guide_fee: Math.max(0, Number(s?.extra_guide_fee ?? DEFAULT_BUSINESS_RULES.settings.extra_guide_fee)),
      pax_per_guide: Math.min(100, Math.max(1, Number(s?.pax_per_guide ?? DEFAULT_BUSINESS_RULES.settings.pax_per_guide))),
      guide_confirm_hours: Math.min(168, Math.max(1, Number(s?.guide_confirm_hours ?? DEFAULT_BUSINESS_RULES.settings.guide_confirm_hours))),
      payment_mode: s?.payment_mode === 'demo' ? 'demo' : 'midtrans'
    },
    tiers,
    policies
  };
}

export function getBusinessRules(): BusinessRules {
  if (cachedRules) return cachedRules;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        cachedRules = normalizeRules(JSON.parse(raw));
        return cachedRules;
      }
    } catch {
      /* abaikan */
    }
  }
  return DEFAULT_BUSINESS_RULES;
}

export function setBusinessRules(rules: BusinessRules): BusinessRules {
  const normalized = normalizeRules(rules);
  cachedRules = normalized;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      /* abaikan */
    }
  }
  return normalized;
}

export async function loadBusinessRules(): Promise<BusinessRules> {
  if (!isSupabaseConfigured) return getBusinessRules();
  try {
    const [s, t, p] = await Promise.all([
      supabase.from('app_settings').select('*'),
      supabase.from('pricing_tiers').select('*').order('min_pax'),
      supabase.from('cancellation_policies').select('*').order('min_days_before', { ascending: false })
    ]);
    if (s.error || t.error || p.error) return getBusinessRules();
    const map = Object.fromEntries((s.data ?? []).map((r: any) => [r.key, r.value]));
    return setBusinessRules({
      settings: {
        platform_fee_percent: Number(map.platform_fee_percent ?? DEFAULT_BUSINESS_RULES.settings.platform_fee_percent),
        extra_guide_fee: Number(map.extra_guide_fee ?? DEFAULT_BUSINESS_RULES.settings.extra_guide_fee),
        pax_per_guide: Number(map.pax_per_guide ?? DEFAULT_BUSINESS_RULES.settings.pax_per_guide),
        guide_confirm_hours: Number(map.guide_confirm_hours ?? DEFAULT_BUSINESS_RULES.settings.guide_confirm_hours),
        payment_mode: map.payment_mode === 'demo' ? 'demo' : 'midtrans'
      },
      tiers: (t.data ?? []).length > 0 ? (t.data as PricingTier[]) : DEFAULT_BUSINESS_RULES.tiers,
      policies: (p.data ?? []).length > 0 ? (p.data as RefundPolicy[]) : DEFAULT_BUSINESS_RULES.policies
    });
  } catch {
    return getBusinessRules();
  }
}

export function calculateTierPrice(
  basePrice: number,
  participants: number,
  rules: BusinessRules = getBusinessRules()
): {
  unitPrice: number;
  originalUnitPrice: number;
  discountPercent: number;
  tierName: string;
} {
  const p = Math.max(1, participants);
  const sortedDesc = [...rules.tiers].sort((a, b) => b.min_pax - a.min_pax);
  const matched = sortedDesc.find((t) => p >= t.min_pax) ?? sortedDesc[sortedDesc.length - 1] ?? DEFAULT_BUSINESS_RULES.tiers[0];
  const discountPercent = Math.min(90, Math.max(0, Number(matched.discount_percent) || 0));
  const unitPrice = Math.round(basePrice * (1 - discountPercent / 100));
  return {
    unitPrice,
    originalUnitPrice: basePrice,
    discountPercent,
    tierName: matched.label || `Min. ${matched.min_pax} Pax`
  };
}

export function calculateRecommendedGuides(
  participants: number,
  rules: BusinessRules = getBusinessRules()
): number {
  const paxPerGuide = Math.max(1, rules.settings.pax_per_guide || 10);
  return Math.max(1, Math.ceil(Math.max(1, participants) / paxPerGuide));
}

export function calculateExtraGuidesFee(
  guidesCount: number,
  rules: BusinessRules = getBusinessRules()
): number {
  const extraGuides = Math.max(0, guidesCount - 1);
  return extraGuides * Math.max(0, rules.settings.extra_guide_fee || 0);
}

export function calculateGuideNetPayout(
  totalAmount: number,
  rules: BusinessRules = getBusinessRules()
): { grossAmount: number; feePercent: number; platformFee: number; netAmount: number } {
  const grossAmount = Math.max(0, Math.round(totalAmount));
  const feePercent = Math.min(50, Math.max(0, rules.settings.platform_fee_percent || 0));
  const platformFee = Math.round((grossAmount * feePercent) / 100);
  return {
    grossAmount,
    feePercent,
    platformFee,
    netAmount: Math.max(0, grossAmount - platformFee)
  };
}

const MONTH_MAP: Record<string, number> = {
  januari: 0, january: 0,
  februari: 1, february: 1,
  maret: 2, march: 2,
  april: 3,
  mei: 4, may: 4,
  juni: 5, june: 5,
  juli: 6, july: 6,
  agustus: 7, august: 7,
  september: 8,
  oktober: 9, october: 9,
  november: 10,
  desember: 11, december: 11
};

export function parseTourDate(value: string): Date | null {
  if (!value) return null;
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }
  const textMatch = value.trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (textMatch) {
    const mIdx = MONTH_MAP[textMatch[2].toLowerCase()];
    if (mIdx !== undefined) {
      return new Date(Number(textMatch[3]), mIdx, Number(textMatch[1]));
    }
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function calculateRefundBreakdown(
  bookingDateStr: string,
  totalAmount: number,
  status: string,
  rules: BusinessRules = getBusinessRules()
): {
  isPaid: boolean;
  daysBefore: number;
  refundPercent: number;
  refundAmount: number;
  policiesSorted: RefundPolicy[];
  activeMinDays: number;
} {
  const policiesSorted = [...rules.policies].sort((a, b) => b.min_days_before - a.min_days_before);
  const isPaid = status !== 'pending_payment';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tourDate = parseTourDate(bookingDateStr);
  const daysBefore = tourDate ? Math.round((tourDate.getTime() - today.getTime()) / 86400000) : 0;

  if (!isPaid) {
    return {
      isPaid: false,
      daysBefore,
      refundPercent: 0,
      refundAmount: 0,
      policiesSorted,
      activeMinDays: -1
    };
  }

  const matched =
    policiesSorted.find((p) => daysBefore >= p.min_days_before) ??
    policiesSorted[policiesSorted.length - 1] ??
    { min_days_before: 0, refund_percent: 0 };

  const refundPercent = Math.min(100, Math.max(0, matched.refund_percent));
  return {
    isPaid: true,
    daysBefore,
    refundPercent,
    refundAmount: Math.round((Math.max(0, totalAmount) * refundPercent) / 100),
    policiesSorted,
    activeMinDays: matched.min_days_before
  };
}
