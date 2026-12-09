import { create } from 'zustand';
import type { Guide, UMKM, Destination } from '../data/mockData';
import { MOCK_GUIDES, MOCK_UMKM, MOCK_DESTINATIONS, AI_KNOWLEDGE_BASE } from '../data/mockData';
import { callGeminiApi, answerFromLiveCatalog } from '../services/geminiService';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { defaultTourDate, MONTHS_ID } from '../lib/dates';
import {
  calculateExtraGuidesFee,
  calculateGuideNetPayout,
  calculateRecommendedGuides,
  calculateRefundBreakdown,
  getBusinessRules
} from '../lib/businessRules';
import { loadCatalog } from '../services/catalogService';
import { fetchCurrentUser, signInWithPassword, signOut, updateProfileRow } from '../services/authService';
import type { PaymentInfo } from '../services/bookingService';
import {
  isUuid, syncLocalGuidesToMock, syncFromServerBridge, getLocalGuideState, updateLocalGuideState, registerLocalGuideAccount,
  createDemoSupportTicket,
  getLocalBookingsForUser, upsertLocalBooking, updateLocalBooking, findLocalBookingByQr,
  isGuideBookedOnDate, hasGuideActiveOrderOnDate, failCompetingPendingBookings,
  getLocalChatMessages, appendLocalChatMessage, getLocalNotifications, pushLocalNotification,
  markAllLocalNotificationsRead, getLocalPoints, addLocalPoints, releaseLocalEscrowToGuide,
  withdrawLocalGuideBalance, createDemoWithdrawal
} from '../services/localDemoBridge';
import {
  fetchNotifications, markNotificationRead, markAllNotificationsRead, subscribeNotifications,
  fetchAiHistory, saveAiMessages, fetchPaymentMode, demoPay, fetchPointsHistory, createTicket, ticketCode
} from '../services/tourismService';
import type { AppNotification, PointsTx } from '../services/tourismService';
import {
  fetchMyBookings, fetchBookingByDbId, createBooking, createPayment, subscribeBookingStatus,
  cancelBookingRpc, guideConfirmRpc, guideStartTourRpc, completeTourRpc, redeemVoucherRpc,
  requestWithdrawalRpc, fetchWalletBalance, fetchPoints, runSmartMatch,
  fetchChat, sendChat, subscribeChat, fetchGuideDestinations, saveGuideDestinations
} from '../services/bookingService';
import type { DestinationItem, TransportOption, FoodCartItem } from '../data/bookingExtras';
import { AVAILABLE_DESTINATIONS, TRANSPORT_OPTIONS, calculatePerPaxPrice } from '../data/bookingExtras';

export type UserRole = 'wisatawan' | 'pemandu' | 'umkm' | 'admin';
export type ScreenType = 
  | 'welcome' 
  | 'login' 
  | 'register' 
  | 'otp' 
  | 'otp-success' 
  | 'home' 
  | 'explore' 
  | 'detail-tour' 
  | 'detail-destinasi' 
  | 'booking-confirm' 
  | 'payment-qris' 
  | 'payment-success' 
  | 'payment-failed' 
  | 'booking-detail' 
  | 'live-tour' 
  | 'review' 
  | 'voucher' 
  | 'voucher-success' 
  | 'profile' 
  | 'edit-profile' 
  | 'help-center' 
  | 'contact-admin' 
  | 'admin-chat' 
  | 'notifications'
  | 'smart-match'
  | 'guide-dashboard'
  | 'direct-chat'
  // Guide registration & verification flow
  | 'guide-register'
  | 'guide-pending-review'
  | 'guide-verification-status'
  | 'guide-verification-approved'
  | 'guide-fix-documents'
  // Guide operational flow
  | 'guide-booking-request'
  | 'guide-reject-booking'
  | 'guide-start-tour'
  | 'guide-tour-active'
  | 'guide-tour-summary'
  | 'guide-no-show-report'
  | 'guide-dispute';

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  phone: string;
  avatar: string;
  points: number;
  level: string;
  isVerified: boolean;
  address?: string;
  city?: string;
  country?: string;
  gender?: string;
  birthDate?: string;   // format ISO yyyy-mm-dd
  languages?: string[];
  travelPreferences?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
  };
}

export interface BookingState {
  id: string;            // kode booking yang tampil di UI (BK-12345)
  dbId?: string;         // uuid baris di database
  touristId?: string;    // id akun wisatawan pemesan
  touristName?: string;  // diisi untuk tampilan pemandu
  touristAvatar?: string;
  voucherCode?: string;
  voucherMinOrder?: number;
  title: string;
  destination: string;
  destinationId?: string;
  destinationImage?: string;
  unitPrice: number;
  guide: Guide | null;
  coGuides?: Guide[];
  guidesCount?: number;
  date: string;
  participants: number;
  totalAmount: number;
  originalAmount: number;
  discountAmount: number;
  paymentMethod: 'QRIS' | 'BCA Virtual Account' | 'GoPay' | 'ShopeePay';
  status: 'draft' | 'pending_payment' | 'escrow_locked' | 'confirmed_by_guide' | 'in_tour' | 'completed' | 'cancelled' | 'disputed' | 'expired';
  checkInQrCode: string;
  meetingPoint: string;
  bundledUMKM?: UMKM | null;
  selectedTransport?: TransportOption | null;
  foodAddOns?: FoodCartItem[];
  includeTransport?: boolean;
  notes?: string;
  createdAt: string;
  paymentExpiresAt?: string;
  failureReason?: string;
  completedAt?: string;
  reviewRating?: number;
  reviewComment?: string;
  noShowReported?: boolean;
  noShowReportedAt?: string;
}

export function computeBookingTotals(draft: BookingState): BookingState {
  const p = Math.max(1, draft.participants || 1);
  const baseDest = AVAILABLE_DESTINATIONS.find(d => d.id === draft.destinationId) || AVAILABLE_DESTINATIONS[0];
  const rawBase = baseDest.unitPrice || 35000;
  const { unitPrice: effectiveUnitPrice } = calculatePerPaxPrice(rawBase, p);
  const tourSubtotal = effectiveUnitPrice * p;

  // Recommended guides from Admin Settings (default 1 guide per 10 people)
  const recommendedGuides = calculateRecommendedGuides(p);
  const count = draft.guidesCount !== undefined ? draft.guidesCount : recommendedGuides;
  const extraGuidesFee = calculateExtraGuidesFee(count);

  const transportFee = draft.selectedTransport ? draft.selectedTransport.price : 0;
  const foodSubtotal = (draft.foodAddOns || []).reduce((acc, item) => acc + item.totalPrice, 0);

  const originalAmount = tourSubtotal + extraGuidesFee + transportFee + foodSubtotal;
  const discountAmount =
    draft.voucherMinOrder && originalAmount < draft.voucherMinOrder
      ? 0
      : (draft.discountAmount || 0);
  const voucherCode =
    draft.voucherMinOrder && originalAmount < draft.voucherMinOrder
      ? undefined
      : draft.voucherCode;
  const voucherMinOrder =
    draft.voucherMinOrder && originalAmount < draft.voucherMinOrder
      ? undefined
      : draft.voucherMinOrder;
  const totalAmount = Math.max(0, originalAmount - discountAmount);

  return {
    ...draft,
    unitPrice: effectiveUnitPrice,
    participants: p,
    guidesCount: count,
    originalAmount,
    discountAmount,
    voucherCode,
    voucherMinOrder,
    totalAmount
  };
}

export interface SmartMatchCriteria {
  interest: string;
  destinationQuery: string;
  date: string;
  budget: number;
  participants: number;
  useGps: boolean;
  manualCity: string;
}

export interface SmartMatchResult {
  destination: DestinationItem;
  availableGuidesCount: number;
  matchScore: number;
  scoringBreakdown: {
    ratingScore: number;
    interestScore: number;
    distanceScore: number;
    budgetScore: number;
    historyScore: number;
    responseScore: number;
  };
  recommendedUMKM: UMKM;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai' | 'admin';
  text: string;
  timestamp: string;
  intent?: 'rekomendasi' | 'info_wisata' | 'bantuan_booking' | 'bantuan_pemandu' | 'out_of_scope';
  isGemini?: boolean;
  recommendations?: any[];
  ticketId?: string;
}

export interface DirectChatMessage {
  id: string;
  bookingId: string;
  senderRole: 'wisatawan' | 'pemandu';
  senderName: string;
  senderAvatar?: string;
  text: string;
  timestamp: string;
}

export const INITIAL_DIRECT_CHAT_MESSAGES: DirectChatMessage[] = [];

/** Booking kosong sebagai nilai awal. Dibuat ulang setelah katalog database selesai dimuat. */
const makeDefaultBooking = (): BookingState => {
  const dest = AVAILABLE_DESTINATIONS[0];
  const unit = dest?.unitPrice ?? 0;
  return {
    id: 'BK-BARU',
    title: dest?.title ?? '',
    destination: dest?.location ?? '',
    destinationId: dest?.id,
    destinationImage: dest?.image,
    unitPrice: unit,
    guide: null,
    coGuides: [],
    guidesCount: 1,
    date: defaultTourDate(),
    participants: 3,
    originalAmount: unit * 3,
    discountAmount: 0,
    totalAmount: unit * 3,
    paymentMethod: 'QRIS',
    status: 'draft',
    checkInQrCode: '',
    meetingPoint: dest?.meetingPoints[0]?.name ?? '',
    bundledUMKM: MOCK_UMKM[0] ?? null,
    selectedTransport: TRANSPORT_OPTIONS[0] ?? null,
    foodAddOns: [],
    includeTransport: false,
    notes: '',
    createdAt: ''
  };
};


interface AppState {
  currentUser: User | null;
  activeScreen: ScreenType;
  darkMode: boolean;
  selectedLanguage: string;
  isAiDrawerOpen: boolean;
  isCancelModalOpen: boolean;
  isAiLoading: boolean;
  catalogReady: boolean;
  selectedDestinationId: string | null;
  notifications: AppNotification[];
  pointsHistory: PointsTx[];
  openDestination: (slug: string) => void;
  loadNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  loadPointsHistory: () => Promise<void>;
  escalateToAdmin: () => Promise<void>;
  demoPayCurrent: () => Promise<void>;
  paymentInfo: PaymentInfo | null;
  bookingBusy: boolean;
  bookingError: string | null;
  chatMessages: ChatMessage[];
  
  // Real booking flow
  activeBooking: BookingState;
  userBookings: BookingState[];
  currentDraftBooking: BookingState | null;

  appliedVoucherCode: string | null;
  pointsBalance: number;

  smartMatchCriteria: SmartMatchCriteria;
  smartMatchResults: SmartMatchResult[];

  // Compatibility fields
  authModalOpen: boolean;
  authInitialTab: 'login' | 'register';
  closeAuthModal: () => void;
  openAuthModal: (tab?: 'login' | 'register') => void;
  devicePreview: 'responsive' | 'mobile' | 'tablet' | 'desktop' | 'tablet-mockup' | 'mobile-mockup';
  setDevicePreview: (mode: any) => void;

  // Actions
  setActiveScreen: (screen: ScreenType) => void;
  setDarkMode: (val: boolean) => void;
  setSelectedLanguage: (lang: string) => void;
  initApp: () => Promise<void>;
  hydrateUser: (opts?: { navigate?: boolean }) => Promise<void>;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => void;
  toggleAiDrawer: (open?: boolean) => void;
  toggleCancelModal: (open?: boolean) => void;
  sendAiMessage: (text: string) => Promise<void>;
  redeemVoucher: (pointsCost: number, voucherCode: string) => Promise<void>;
  
  // Enhanced booking actions
  initDraftBooking: (dest?: DestinationItem | string, guide?: Guide | string) => void;
  setBookingDestination: (dest: DestinationItem) => void;
  setBookingParticipants: (num: number) => void;
  setBookingDate: (date: string) => void;
  setBookingMeetingPoint: (mp: string) => void;
  setBookingGuide: (guide: Guide) => void;
  setBookingGuidesCount: (count: number) => void;
  setBookingTransport: (transport: TransportOption) => void;
  addFoodAddOn: (item: FoodCartItem) => void;
  updateFoodAddOnQty: (cartId: string, delta: number) => void;
  removeFoodAddOn: (cartId: string) => void;
  clearFoodAddOns: () => void;
  applyPointsDiscount: () => void;
  applyVoucherCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeVoucherCode: () => void;
  processPaymentSuccess: () => Promise<void>;
  cancelActiveBooking: () => Promise<void>;
  rescheduleBooking: (bookingId: string, newDate: string) => Promise<{ ok: boolean; message: string }>;
  reportTouristNoShow: (bookingId: string) => void;
  updateUserProfile: (profile: Partial<User>) => void;

  setSmartMatchCriteria: (criteria: Partial<SmartMatchCriteria>) => void;
  executeSmartMatch: () => Promise<void>;
  startBooking: (guide: Guide, destination?: Destination, bundledUMKM?: UMKM) => void;
  confirmPayment: (method: 'QRIS' | 'BCA Virtual Account' | 'GoPay' | 'ShopeePay') => Promise<void>;
  resumePendingPayment: (bookingId: string) => void;
  expirePendingBooking: (bookingId: string) => void;
  guideConfirmBooking: (bookingId?: string) => Promise<void>;
  setActiveBookingById: (bookingId: string) => void;
  markTourCompleted: (bookingId?: string) => void;
  completeTourCheckOut: (rating: number, reviewText: string, bookingId?: string) => Promise<void>;
  cancelBookingById: (bookingId?: string) => Promise<void>;

  // Authentication redirection & Direct Chat
  redirectAfterLogin: ScreenType | null;
  setRedirectAfterLogin: (screen: ScreenType | null) => void;
  directChatMessages: DirectChatMessage[];
  activeChatBookingId: string;
  setActiveChatBookingId: (bookingId: string) => void;
  sendDirectChatMessage: (bookingId: string, text: string) => Promise<void>;
  openDirectChat: (bookingId?: string) => Promise<void>;

  // Guide operational flow
  guideAvailability: boolean;
  setGuideAvailability: (available: boolean) => Promise<void>;
  toggleGuideAvailability: () => Promise<void>;
  guideWithdrawableBalance: number;
  withdrawGuideBalance: (amount?: number, bankInfo?: { bank: string; account: string; holder: string }) => Promise<{ ok: boolean; error?: string }>;
  guideValidateQr: (qrCode: string) => Promise<{ success: boolean; message: string }>;
  guideManagedDestinations: string[];
  setGuideManagedDestinations: (destIds: string[]) => Promise<void>;
  updateGuidePricingSettings: (pricePerDay: number, location: string, maxPax: number) => Promise<void>;
  refreshLocalSync: () => Promise<void>;
}

// ---------- helper realtime ----------
let authListenerBound = false;
let stopPayment: (() => void) | null = null;
let stopChat: (() => void) | null = null;
let stopNotif: (() => void) | null = null;
const stopChatWatcher = () => { stopChat?.(); stopChat = null; };
const stopWatchers = () => { stopPayment?.(); stopPayment = null; stopChatWatcher(); stopNotif?.(); stopNotif = null; };

const chatContext = (booking: BookingState, me: User) => {
  const myRole: 'wisatawan' | 'pemandu' = me.role === 'pemandu' ? 'pemandu' : 'wisatawan';
  const guide = booking.guide;
  return {
    me: me.id,
    myRole,
    names: { me: me.name, other: myRole === 'pemandu' ? 'Wisatawan' : guide?.name ?? 'Pemandu' },
    avatars: { me: me.avatar, other: myRole === 'pemandu' ? '' : guide?.avatar ?? '' }
  };
};

/** Pantau status booking: begitu webhook pembayaran mengubahnya, layar otomatis pindah ke "berhasil". */
function watchBookingPayment(dbId: string, set: any) {
  stopPayment?.();
  stopPayment = subscribeBookingStatus(dbId, async (status) => {
    if (status === 'pending_payment') return;
    const fresh = await fetchBookingByDbId(dbId);
    if (!fresh) return;
    set((state: AppState) => ({
      activeBooking: state.activeBooking.dbId === dbId ? fresh : state.activeBooking,
      userBookings: state.userBookings.map((b) => (b.dbId === dbId ? fresh : b)),
      activeScreen:
        state.activeScreen === 'payment-qris'
          ? status === 'cancelled' || status === 'expired' ? 'payment-failed' : 'payment-success'
          : state.activeScreen
    }));
    stopPayment?.(); stopPayment = null;
  });
}

export const useAppStore = create<AppState>((set, get) => ({
  // Default di awal belum login (unauthenticated visitor)
  currentUser: null,
  redirectAfterLogin: null,
  setRedirectAfterLogin: (screen) => set({ redirectAfterLogin: screen }),

  // Direct chat between guide and booking customer
  directChatMessages: INITIAL_DIRECT_CHAT_MESSAGES,
  activeChatBookingId: '',
  guideAvailability: true,
  guideWithdrawableBalance: 0,

  activeScreen: 'welcome',
  darkMode: false,
  selectedLanguage: (typeof window !== 'undefined' && window.localStorage.getItem('zhs_lang_v1')) || 'Bahasa Indonesia',
  isAiDrawerOpen: false,
  isCancelModalOpen: false,
  isAiLoading: false,
  appliedVoucherCode: null,
  pointsBalance: 0,
  catalogReady: false,
  selectedDestinationId: null,
  notifications: [],
  pointsHistory: [],
  paymentInfo: null,
  bookingBusy: false,
  bookingError: null,

  // Real booking flow: initialized with sample realistic booking history
  activeBooking: makeDefaultBooking(),
  userBookings: [],
  currentDraftBooking: null,

  // Compatibility stubs for modals & previews
  authModalOpen: false,
  authInitialTab: 'login',
  closeAuthModal: () => {},
  openAuthModal: () => {},
  devicePreview: 'desktop',
  setDevicePreview: () => {},

  smartMatchCriteria: {
    interest: 'Hidden Spot Alam & Mata Air',
    destinationQuery: 'Purwakarta & Sekitarnya',
    date: defaultTourDate(),
    budget: 450000,
    participants: 3,
    useGps: true,
    manualCity: 'Purwakarta'
  },
  smartMatchResults: [],

  chatMessages: [
    {
      id: 'm-welcome',
      sender: 'ai',
      text: 'Halo! Saya Phoenix, Asisten AI Resmi Zam Zam Hidden Spot. Anda bisa menanyakan rekomendasi tur, sejarah & cagar budaya, sistem Escrow Dana Aman Terjaga, atau pertanyaan umum apa saja!',
      timestamp: '10:00 WIB'
    }
  ],

  setActiveScreen: (screen) => set({ activeScreen: screen }),
  setDarkMode: (val) => {
    if (typeof document !== 'undefined') {
      if (val) {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
      }
    }
    set({ darkMode: val });
  },
  setSelectedLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('zhs_lang_v1', lang);
      } catch {
        /* abaikan */
      }
    }
    set({ selectedLanguage: lang });
  },
  
  openDestination: (slug) => {
    const dest = AVAILABLE_DESTINATIONS.find((d) => d.id === slug);
    if (!dest) return;
    get().initDraftBooking(dest);
    set({ selectedDestinationId: slug });
    
    // Gating login: Jika pengguna belum login, wajib login dulu untuk menelusuri detail wisata
    const { currentUser } = get();
    if (!currentUser) {
      set({ redirectAfterLogin: 'detail-tour', activeScreen: 'login' });
    } else {
      set({ activeScreen: 'detail-tour' });
    }
  },

  loadNotifications: async () => {
    const user = get().currentUser;
    if (user && !isUuid(user.id)) {
      set({ notifications: getLocalNotifications(user.id) });
      return;
    }
    try {
      set({ notifications: await fetchNotifications() });
    } catch (e) {
      console.error('[ZHS] Gagal memuat notifikasi:', e);
    }
  },

  markNotificationRead: async (id) => {
    const user = get().currentUser;
    set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)) }));
    if (user && !isUuid(user.id)) return;
    try { await markNotificationRead(id); } catch (e) { console.error(e); }
  },

  markAllNotificationsRead: async () => {
    const user = get().currentUser;
    if (!user) return;
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, isRead: true })) }));
    if (!isUuid(user.id)) {
      markAllLocalNotificationsRead(user.id);
      return;
    }
    try { await markAllNotificationsRead(user.id); } catch (e) { console.error(e); }
  },

  loadPointsHistory: async () => {
    const user = get().currentUser;
    if (!user) return;
    try {
      set({ pointsHistory: await fetchPointsHistory(user.id) });
    } catch (e) {
      console.error('[ZHS] Gagal memuat riwayat poin:', e);
    }
  },

  // Dari chat AI: buat tiket bantuan berisi cuplikan percakapan, balasan admin muncul di Pusat Bantuan.
  escalateToAdmin: async () => {
    const time = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const push = (sender: 'ai' | 'admin', text: string, ticketId?: string) =>
      set((s) => ({ chatMessages: [...s.chatMessages, { id: `${sender}-${Date.now()}`, sender, text, timestamp: time(), ticketId }] }));
    const { currentUser, chatMessages } = get();
    if (!currentUser) {
      push('ai', 'Untuk menghubungi Admin, silakan masuk ke akun Anda terlebih dahulu. Saya akan mengarahkan Anda ke halaman masuk.');
      set({ redirectAfterLogin: 'admin-chat', activeScreen: 'login', isAiDrawerOpen: false });
      return;
    }
    const transcript = chatMessages
      .filter((m) => m.sender !== 'admin')
      .slice(-8)
      .map((m) => `${m.sender === 'user' ? 'Saya' : 'AI'}: ${m.text}`)
      .join('\n');
    const subject = 'Bantuan dari chat AI';
    const body = `Saya meminta bantuan langsung dari Admin.\n\nCuplikan percakapan:\n${transcript}`;
    try {
      let id = '';
      if (isUuid(currentUser.id)) {
        try {
          id = await createTicket(subject, body, 'ai_handoff');
        } catch (err: any) {
          if (!/harus login/i.test(String(err?.message ?? ''))) throw err;
          id = createDemoSupportTicket(currentUser.id, currentUser.name, subject, body, 'ai_handoff');
        }
      } else {
        id = createDemoSupportTicket(currentUser.id, currentUser.name, subject, body, 'ai_handoff');
      }
      const code = ticketCode(id);
      const wibHour = parseInt(
        new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }).format(new Date()),
        10
      );
      const isOutsideHours = wibHour < 8 || wibHour >= 22;
      const hoursNote = isOutsideHours
        ? ' Catatan: Saat ini di luar jam operasional admin (08:00–22:00 WIB), pesan Anda tetap tersimpan dan akan dibalas mulai pukul 08:00 WIB.'
        : '';
      push('admin', `Tiket bantuan ${code} sudah dibuat dan diteruskan ke Admin. Anda dapat melanjutkan chat langsung dengan tim ZHS.${hoursNote}`, code);
    } catch (e: any) {
      push('ai', `Maaf, tiket belum bisa dibuat: ${e?.message ?? 'terjadi kesalahan'}.`);
    }
  },

  demoPayCurrent: async () => {
    const booking = get().activeBooking;
    const user = get().currentUser;
    if (!booking.dbId) return;
    if (booking.dbId.startsWith('local-') || (user && !isUuid(user.id))) {
      await syncFromServerBridge();

      // 1) Cek apakah batas waktu 1 jam sudah habis
      if (booking.paymentExpiresAt && Date.now() > new Date(booking.paymentExpiresAt).getTime()) {
        const expiredBooking = updateLocalBooking(booking.dbId, (b) => ({
          ...b,
          status: 'expired',
          failureReason: 'Batas waktu pembayaran 1 jam telah habis.'
        })) ?? { ...booking, status: 'expired' as const, failureReason: 'Batas waktu pembayaran 1 jam telah habis.' };
        set((state) => ({
          activeBooking: expiredBooking,
          userBookings: state.userBookings.map((b) => (b.id === expiredBooking.id ? expiredBooking : b)),
          activeScreen: 'payment-failed'
        }));
        return;
      }

      // 2) Cek apakah ada wisatawan lain yang sudah membayar duluan di tanggal yang sama
      if (booking.guide?.id && isGuideBookedOnDate(booking.guide.id, booking.date, booking.id)) {
        const reason = `Pembayaran gagal: pemandu ${booking.guide.name} sudah dibooking oleh orang lain pada tanggal ${booking.date}.`;
        const failedBooking = updateLocalBooking(booking.dbId, (b) => ({
          ...b,
          status: 'cancelled',
          failureReason: reason
        })) ?? { ...booking, status: 'cancelled' as const, failureReason: reason };
        set((state) => ({
          activeBooking: failedBooking,
          userBookings: state.userBookings.map((b) => (b.id === failedBooking.id ? failedBooking : b)),
          activeScreen: 'payment-failed'
        }));
        return;
      }

      const updated = updateLocalBooking(booking.dbId, (b) => ({
        ...b,
        status: 'escrow_locked'
      }));
      if (updated) {
        if (updated.guide?.id) {
          failCompetingPendingBookings(updated.guide.id, updated.date, updated.id);
          pushLocalNotification(updated.guide.id, {
            title: 'Permintaan Booking Baru Masuk!',
            body: `${updated.touristName || 'Wisatawan'} memesan "${updated.title}" (${updated.date}). Dana Rp ${updated.totalAmount.toLocaleString('id-ID')} sudah aman di Escrow.`,
            linkScreen: 'guide-booking-request'
          });
        }
        set((state) => ({
          activeBooking: updated,
          userBookings: state.userBookings.map((b) => (b.id === updated.id ? updated : b)),
          activeScreen: 'payment-success'
        }));
      }
      return;
    }
    try {
      await demoPay(booking.dbId);
      await get().processPaymentSuccess();
    } catch (e: any) {
      window.alert(e?.message ?? 'Pembayaran uji gagal');
    }
  },

  initApp: async () => {
    syncLocalGuidesToMock();
    await loadCatalog();
    await syncFromServerBridge();
    set({ catalogReady: true, activeBooking: makeDefaultBooking() });
    await get().hydrateUser();
    if (!authListenerBound) {
      authListenerBound = true;
      supabase.auth.onAuthStateChange((event) => {
        // jangan memanggil supabase secara sinkron di dalam callback ini
        setTimeout(() => {
          if (event === 'SIGNED_IN' && !get().currentUser) void get().hydrateUser({ navigate: true });
          if (event === 'SIGNED_OUT') set({ currentUser: null, userBookings: [], activeScreen: 'welcome' });
        }, 0);
      });
    }
  },

  hydrateUser: async (opts) => {
    const user = await fetchCurrentUser();
    if (!user) {
      if (typeof window !== 'undefined' && window.localStorage.getItem('zhs_remember_me') !== 'false') {
        try {
          const raw = window.localStorage.getItem('zhs_remembered_user');
          if (raw) {
            const remembered = JSON.parse(raw) as User;
            if (remembered?.id && !isUuid(remembered.id)) {
              await syncFromServerBridge();
              syncLocalGuidesToMock();
              const bookings = getLocalBookingsForUser(remembered.id, remembered.role);
              const notifications = getLocalNotifications(remembered.id);
              const chatMessages = getLocalChatMessages();
              const { activeScreen, redirectAfterLogin } = get();
              const onAuthScreen = ['welcome', 'login', 'register'].includes(activeScreen);

              if (remembered.role === 'pemandu') {
                const gState = getLocalGuideState(remembered.id);
                set({
                  currentUser: remembered,
                  activeScreen: (opts?.navigate || onAuthScreen) ? 'guide-dashboard' : activeScreen,
                  userBookings: bookings,
                  activeBooking: bookings[0] ?? makeDefaultBooking(),
                  guideWithdrawableBalance: gState?.withdrawableBalance ?? 0,
                  guideAvailability: gState?.isAvailable ?? true,
                  guideManagedDestinations: gState?.destinationIds ?? ['situ-buleud', 'pasir-langlang', 'curug-tilu', 'gracia-spa'],
                  notifications,
                  directChatMessages: chatMessages,
                  redirectAfterLogin: null
                });
                return;
              }

              const pts = getLocalPoints(remembered.id);
              set({
                currentUser: { ...remembered, points: pts },
                pointsBalance: pts,
                userBookings: bookings,
                activeBooking: get().currentDraftBooking ? get().activeBooking : (bookings[0] ?? makeDefaultBooking()),
                notifications,
                directChatMessages: chatMessages,
                activeScreen: (opts?.navigate || onAuthScreen) ? (redirectAfterLogin || 'home') : activeScreen,
                redirectAfterLogin: null
              });
              return;
            }
          }
        } catch {
          window.localStorage.removeItem('zhs_remembered_user');
        }
      }
      return;
    }
    if (user.role === 'admin') return; // admin hanya masuk lewat halaman admin yang terpisah
    const isGuide = user.role === 'pemandu';
    const [bookings, balance, managed, guideRow] = await Promise.all([
      fetchMyBookings(user.id, user.role).catch(() => [] as BookingState[]),
      isGuide ? fetchWalletBalance(user.id).catch(() => 0) : Promise.resolve(0),
      isGuide ? fetchGuideDestinations(user.id).catch(() => [] as string[]) : Promise.resolve(null),
      isGuide
        ? supabase.from('guides').select('is_available').eq('id', user.id).maybeSingle().then((r) => r.data, () => null)
        : Promise.resolve(null)
    ]);
    if (typeof window !== 'undefined' && window.location.hash.includes('access_token')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const { redirectAfterLogin, activeScreen } = get();
    const onAuthScreen = ['welcome', 'login', 'register'].includes(activeScreen);
    let next: ScreenType = activeScreen;
    if (opts?.navigate || onAuthScreen) {
      next = redirectAfterLogin && !isGuide ? redirectAfterLogin : isGuide ? 'guide-dashboard' : 'home';
    }
    syncLocalGuidesToMock();
    set((state) => ({
      currentUser: user,
      userBookings: bookings,
      activeBooking: state.currentDraftBooking ? state.activeBooking : bookings[0] ?? state.activeBooking,
      pointsBalance: user.points,
      guideWithdrawableBalance: balance,
      guideAvailability: guideRow ? Boolean(guideRow.is_available) : state.guideAvailability,
      guideManagedDestinations: managed ?? state.guideManagedDestinations,
      activeScreen: next,
      redirectAfterLogin: null
    }));

    // Notifikasi (realtime) dan riwayat chat AI milik user
    void get().loadNotifications();
    stopNotif?.();
    stopNotif = subscribeNotifications(user.id, (n) =>
      set((s) => ({ notifications: [n, ...s.notifications.filter((x) => x.id !== n.id)] }))
    );
    fetchAiHistory(user.id)
      .then((rows) => {
        if (rows.length === 0) return;
        const toMsg = (r: (typeof rows)[number]) => ({
          id: r.id,
          sender: r.sender,
          text: r.body,
          timestamp: new Date(r.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
          isGemini: r.sender === 'ai'
        });
        set((s) => ({ chatMessages: [s.chatMessages[0], ...rows.map(toMsg)] }));
      })
      .catch(() => undefined);
  },

  signIn: async (email, password, rememberMe = true) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('zhs_remember_me', rememberMe ? 'true' : 'false');
      if (!rememberMe) {
        window.localStorage.removeItem('zhs_remembered_user');
      }
    }
    const user = await signInWithPassword(email, password);
    if (user && !isUuid(user.id)) {
      if (typeof window !== 'undefined' && rememberMe) {
        window.localStorage.setItem('zhs_remembered_user', JSON.stringify(user));
      }
      await syncFromServerBridge();
      syncLocalGuidesToMock();
      const bookings = getLocalBookingsForUser(user.id, user.role);
      const notifications = getLocalNotifications(user.id);
      const chatMessages = getLocalChatMessages();

      if (user.role === 'pemandu') {
        const gState = getLocalGuideState(user.id);
        set({
          currentUser: user,
          activeScreen: 'guide-dashboard',
          userBookings: bookings,
          activeBooking: bookings[0] ?? makeDefaultBooking(),
          guideWithdrawableBalance: gState?.withdrawableBalance ?? 0,
          guideAvailability: gState?.isAvailable ?? true,
          guideManagedDestinations: gState?.destinationIds ?? ['situ-buleud', 'pasir-langlang', 'curug-tilu', 'gracia-spa'],
          notifications,
          directChatMessages: chatMessages
        });
        return;
      }

      const pts = getLocalPoints(user.id);
      set({
        currentUser: { ...user, points: pts },
        pointsBalance: pts,
        userBookings: bookings,
        activeBooking: get().currentDraftBooking ? get().activeBooking : (bookings[0] ?? makeDefaultBooking()),
        notifications,
        directChatMessages: chatMessages,
        activeScreen: get().redirectAfterLogin || 'home',
        redirectAfterLogin: null
      });
      return;
    }
    await get().hydrateUser({ navigate: true });
  },

  logout: () => {
    stopWatchers();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('zhs_remembered_user');
    }
    void signOut();
    set({
      currentUser: null, userBookings: [], activeBooking: makeDefaultBooking(), currentDraftBooking: null,
      pointsBalance: 0, guideWithdrawableBalance: 0, directChatMessages: [], paymentInfo: null,
      notifications: [], pointsHistory: [], chatMessages: get().chatMessages.slice(0, 1), selectedDestinationId: null,
      activeScreen: 'welcome', redirectAfterLogin: null
    });
  },

  toggleAiDrawer: (open) => set((state) => ({ 
    isAiDrawerOpen: open !== undefined ? open : !state.isAiDrawerOpen 
  })),

  toggleCancelModal: (open) => set((state) => ({ 
    isCancelModalOpen: open !== undefined ? open : !state.isCancelModalOpen 
  })),

  sendAiMessage: async (text) => {
    const time = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const history = get().chatMessages;
    set((state) => ({
      chatMessages: [...state.chatMessages, { id: `usr-${Date.now()}`, sender: 'user', text, timestamp: time() }],
      isAiLoading: true
    }));
    let reply: string;
    let failed = false;
    try {
      reply = await callGeminiApi(text, history);
    } catch (err) {
      console.warn('AI Edge Function fallback ke pencarian database lokal:', err);
      failed = true;
      reply = answerFromLiveCatalog(text);
    }
    const me = get().currentUser;
    if (me && !failed) void saveAiMessages(me.id, [{ sender: 'user', body: text }, { sender: 'ai', body: reply }]);
    set((state) => ({
      chatMessages: [...state.chatMessages, { id: `ai-${Date.now()}`, sender: 'ai', text: reply, timestamp: time(), isGemini: true }],
      isAiLoading: false
    }));
  },

  redeemVoucher: async (pointsCost, voucherCode) => {
    const user = get().currentUser;
    const saveLocalRedeemed = (uid: string, code: string) => {
      if (typeof window === 'undefined') return;
      try {
        const key = `zhs_redeemed_vouchers_${uid}`;
        const prev: string[] = JSON.parse(window.localStorage.getItem(key) || '[]');
        if (!prev.includes(code)) {
          window.localStorage.setItem(key, JSON.stringify([...prev, code]));
        }
      } catch {
        /* abaikan */
      }
    };

    if (pointsCost <= 0) {
      if (user) saveLocalRedeemed(user.id, voucherCode);
      set({ appliedVoucherCode: voucherCode, activeScreen: 'voucher-success' });
      return;
    }

    if (user && !isUuid(user.id)) {
      const currentPts = getLocalPoints(user.id);
      if (currentPts < pointsCost) {
        window.alert('Poin loyalitas Anda belum mencukupi untuk menukar voucher ini.');
        return;
      }
      const nextPts = addLocalPoints(user.id, -pointsCost);
      saveLocalRedeemed(user.id, voucherCode);
      set({
        pointsBalance: nextPts,
        currentUser: { ...user, points: nextPts },
        appliedVoucherCode: voucherCode,
        activeScreen: 'voucher-success'
      });
      return;
    }
    try {
      await redeemVoucherRpc(voucherCode); // potong poin & catat voucher di server
      const points = user ? await fetchPoints(user.id) : 0;
      if (user) saveLocalRedeemed(user.id, voucherCode);
      set({
        pointsBalance: points,
        currentUser: user ? { ...user, points } : null,
        appliedVoucherCode: voucherCode,
        activeScreen: 'voucher-success'
      });
    } catch (err: any) {
      const msg = String(err?.message ?? '');
      if (/voucher tidak ada|not found/i.test(msg)) {
        const currentPts = get().pointsBalance;
        if (currentPts < pointsCost) {
          window.alert('Poin loyalitas Anda belum mencukupi untuk menukar voucher ini.');
          return;
        }
        const nextPts = currentPts - pointsCost;
        if (user) saveLocalRedeemed(user.id, voucherCode);
        set({ pointsBalance: nextPts, appliedVoucherCode: voucherCode, activeScreen: 'voucher-success' });
        return;
      }
      window.alert(err.message ?? 'Gagal menukar voucher');
    }
  },

  initDraftBooking: (dest?: DestinationItem | string, guide?: Guide | string) => {
    let targetDest: DestinationItem = AVAILABLE_DESTINATIONS[0];
    if (typeof dest === 'object' && dest !== null) {
      targetDest = dest;
    } else if (typeof dest === 'string') {
      const found = AVAILABLE_DESTINATIONS.find(d => 
        d.title.toLowerCase().includes(dest.toLowerCase()) ||
        d.location.toLowerCase().includes(dest.toLowerCase())
      );
      if (found) targetDest = found;
    }

    let targetGuide: Guide | null = null;
    if (guide && typeof guide === 'object') {
      if (guide.isAvailable !== false) targetGuide = guide;
    } else if (typeof guide === 'string') {
      const foundGuide = MOCK_GUIDES.find(g => 
        g.isAvailable !== false && (
          g.name.toLowerCase().includes(guide.toLowerCase()) ||
          g.location.toLowerCase().includes(guide.toLowerCase())
        )
      );
      if (foundGuide) targetGuide = foundGuide;
    }
    if (targetGuide && targetGuide.destinationIds && !targetGuide.destinationIds.includes(targetDest.id)) {
      targetGuide = null;
    }

    const initialParticipants = 3;
    const initialGuidesCount = 1;

    const baseDraft: BookingState = {
      id: `BK-${Math.floor(10000 + Math.random() * 90000)}`,
      title: targetDest.title,
      destination: targetDest.location,
      destinationId: targetDest.id,
      destinationImage: targetDest.image,
      unitPrice: targetDest.unitPrice,
      guide: targetGuide,
      coGuides: [],
      guidesCount: initialGuidesCount,
      date: defaultTourDate(),
      participants: initialParticipants,
      originalAmount: targetDest.unitPrice * initialParticipants,
      discountAmount: 0,
      totalAmount: targetDest.unitPrice * initialParticipants,
      paymentMethod: 'QRIS',
      status: 'pending_payment',
      checkInQrCode: `ZHS-QR-${Math.random().toString(36).substring(7).toUpperCase()}`,
      meetingPoint: targetDest.meetingPoints[0]?.name || 'Stasiun Purwakarta',
      bundledUMKM: MOCK_UMKM[0],
      selectedTransport: TRANSPORT_OPTIONS[0],
      foodAddOns: [],
      includeTransport: false,
      notes: '',
      createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    };

    const finalizedDraft = computeBookingTotals(baseDraft);
    set({ currentDraftBooking: finalizedDraft, activeBooking: finalizedDraft });
  },

  setBookingDestination: (dest) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const keepGuide =
        draft.guide &&
        draft.guide.isAvailable !== false &&
        (!draft.guide.destinationIds || draft.guide.destinationIds.includes(dest.id))
          ? draft.guide
          : null;
      const updated = computeBookingTotals({
        ...draft,
        guide: keepGuide,
        title: dest.title,
        destination: dest.location,
        destinationId: dest.id,
        destinationImage: dest.image,
        unitPrice: dest.unitPrice,
        meetingPoint: dest.meetingPoints[0]?.name || draft.meetingPoint
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  setBookingParticipants: (num) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const p = Math.max(1, num);
      const recommendedGuides = Math.ceil(p / 10);
      const updated = computeBookingTotals({
        ...draft,
        participants: p,
        guidesCount: recommendedGuides
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  setBookingDate: (date) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking;
      const keepGuide =
        draft.guide && !isGuideBookedOnDate(draft.guide.id, date, draft.id)
          ? draft.guide
          : null;
      const updated = { ...draft, date, guide: keepGuide };
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  setBookingMeetingPoint: (meetingPoint) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking;
      const updated = { ...draft, meetingPoint };
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  setBookingGuide: (guide) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking;
      const updated = { ...draft, guide };
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  setBookingGuidesCount: (count) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const updated = computeBookingTotals({
        ...draft,
        guidesCount: Math.max(1, count)
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  setBookingTransport: (transport) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const updated = computeBookingTotals({
        ...draft,
        selectedTransport: transport,
        includeTransport: transport.id !== 'none'
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  addFoodAddOn: (item) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const currentList = draft.foodAddOns || [];
      const existingIdx = currentList.findIndex((i) => i.cartId === item.cartId);
      let newList: FoodCartItem[];
      if (existingIdx >= 0) {
        newList = currentList.map((i, idx) =>
          idx === existingIdx
            ? { ...i, quantity: i.quantity + item.quantity, totalPrice: (i.quantity + item.quantity) * i.unitPrice }
            : i
        );
      } else {
        newList = [...currentList, item];
      }
      const updated = computeBookingTotals({
        ...draft,
        foodAddOns: newList
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  updateFoodAddOnQty: (cartId, delta) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const currentList = draft.foodAddOns || [];
      const newList = currentList
        .map((item) => {
          if (item.cartId !== cartId) return item;
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          return {
            ...item,
            quantity: newQty,
            totalPrice: newQty * item.unitPrice
          };
        })
        .filter(Boolean) as FoodCartItem[];

      const updated = computeBookingTotals({
        ...draft,
        foodAddOns: newList
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  removeFoodAddOn: (cartId) => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const currentList = draft.foodAddOns || [];
      const newList = currentList.filter((i) => i.cartId !== cartId);
      const updated = computeBookingTotals({
        ...draft,
        foodAddOns: newList
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  clearFoodAddOns: () => {
    set((state) => {
      const draft = state.currentDraftBooking || state.activeBooking || makeDefaultBooking();
      const updated = computeBookingTotals({
        ...draft,
        foodAddOns: []
      });
      return { currentDraftBooking: updated, activeBooking: updated };
    });
  },

  applyPointsDiscount: async () => {
    const draft = get().currentDraftBooking || get().activeBooking;
    try {
      await redeemVoucherRpc('POIN50K'); // tukar 500 poin -> voucher Rp 50.000 (divalidasi server)
      const user = get().currentUser;
      const points = user ? await fetchPoints(user.id) : get().pointsBalance;
      const updated = computeBookingTotals({ ...draft, discountAmount: 50000, voucherCode: 'POIN50K', voucherMinOrder: 0 });
      set({ currentDraftBooking: updated, activeBooking: updated, pointsBalance: points });
    } catch (err: any) {
      window.alert(err.message ?? 'Poin tidak cukup');
    }
  },

  applyVoucherCode: async (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, message: 'Masukkan kode promo terlebih dahulu.' };
    const draft = get().currentDraftBooking || get().activeBooking || makeDefaultBooking();
    const base = computeBookingTotals({ ...draft, discountAmount: 0, voucherCode: undefined, voucherMinOrder: undefined });

    let row: any = null;
    if (isSupabaseConfigured) {
      const { data } = await supabase.from('vouchers').select('*').ilike('code', code).maybeSingle();
      row = data;
    }

    if (!row) {
      const builtIn: Record<string, { discount_amount: number; discount_percent?: number; min_order: number; is_active: boolean }> = {
        ZHSHEMAT: { discount_amount: 20000, min_order: 50000, is_active: true },
        ZHSBARU: { discount_amount: 15000, min_order: 30000, is_active: true },
        EXPLORE10: { discount_amount: 0, discount_percent: 10, min_order: 50000, is_active: true }
      };
      row = builtIn[code] ?? null;
    }

    if (!row) {
      return { ok: false, message: `Kode promo "${code}" tidak ditemukan atau tidak valid.` };
    }
    if (row.is_active === false) {
      return { ok: false, message: `Kode promo "${code}" sudah dinonaktifkan.` };
    }
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
      return { ok: false, message: `Kode promo "${code}" sudah kedaluwarsa.` };
    }
    if (typeof row.usage_limit === 'number' && typeof row.used_count === 'number' && row.used_count >= row.usage_limit) {
      return { ok: false, message: `Kuota pemakaian kode promo "${code}" sudah habis.` };
    }
    const minOrder = Number(row.min_order ?? 0);
    if (base.originalAmount < minOrder) {
      return {
        ok: false,
        message: `Minimal transaksi Rp ${minOrder.toLocaleString('id-ID')} untuk memakai kode "${code}".`
      };
    }

    let discount = Number(row.discount_amount ?? 0);
    if (!discount && row.discount_percent) {
      discount = Math.round((base.originalAmount * Number(row.discount_percent)) / 100);
    }
    discount = Math.min(discount, base.originalAmount);
    if (discount <= 0) {
      return { ok: false, message: `Kode promo "${code}" tidak memberikan potongan pada pesanan ini.` };
    }

    const updated = computeBookingTotals({
      ...base,
      discountAmount: discount,
      voucherCode: code,
      voucherMinOrder: minOrder
    });
    set({ currentDraftBooking: updated, activeBooking: updated, appliedVoucherCode: code });
    return {
      ok: true,
      message: `Kode "${code}" diterapkan! Hemat Rp ${discount.toLocaleString('id-ID')}.`
    };
  },

  removeVoucherCode: () => {
    const draft = get().currentDraftBooking || get().activeBooking;
    if (!draft) return;
    const updated = computeBookingTotals({
      ...draft,
      discountAmount: 0,
      voucherCode: undefined,
      voucherMinOrder: undefined
    });
    set({ currentDraftBooking: updated, activeBooking: updated, appliedVoucherCode: null });
  },

  rescheduleBooking: async (bookingId, newDate) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (!newDate || newDate < todayIso) {
      return { ok: false, message: 'Pilih tanggal baru minimal hari ini atau mendatang.' };
    }
    const target = get().userBookings.find((b) => b.id === bookingId) || get().activeBooking;
    if (!target) return { ok: false, message: 'Pesanan tidak ditemukan.' };
    if (target.guide?.id && isGuideBookedOnDate(target.guide.id, newDate, target.id)) {
      return { ok: false, message: `Pemandu ${target.guide.name} sudah ter-booking pada tanggal ${newDate}.` };
    }
    if (target.dbId && isUuid(target.dbId) && isSupabaseConfigured) {
      const { error } = await supabase.from('bookings').update({ tour_date: newDate }).eq('id', target.dbId);
      if (error) return { ok: false, message: error.message };
    }
    const updatedBooking = { ...target, date: newDate };
    updateLocalBooking(target.id, (b) => ({ ...b, date: newDate }));
    if (target.guide?.id) {
      pushLocalNotification(target.guide.id, {
        title: 'Jadwal Tur Diubah Wisatawan',
        body: `Pesanan ${target.id} (${target.title}) dijadwalkan ulang ke ${newDate}.`,
        linkScreen: 'guide-dashboard'
      });
    }
    set((state) => ({
      activeBooking: state.activeBooking.id === target.id ? updatedBooking : state.activeBooking,
      userBookings: state.userBookings.map((b) => (b.id === target.id ? updatedBooking : b))
    }));
    return { ok: true, message: `Jadwal tur berhasil diubah ke ${newDate}.` };
  },

  reportTouristNoShow: (bookingId) => {
    const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    updateLocalBooking(bookingId, (b) => ({
      ...b,
      noShowReported: true,
      noShowReportedAt: now
    }));
    set((state) => ({
      activeBooking:
        state.activeBooking.id === bookingId
          ? { ...state.activeBooking, noShowReported: true, noShowReportedAt: now }
          : state.activeBooking,
      userBookings: state.userBookings.map((b) =>
        b.id === bookingId ? { ...b, noShowReported: true, noShowReportedAt: now } : b
      )
    }));
  },

  // Dipanggil tombol "Cek Status Pembayaran". Status asli datang dari webhook payment gateway.
  processPaymentSuccess: async () => {
    const current = get().activeBooking;
    if (!current.dbId) return;
    const fresh = await fetchBookingByDbId(current.dbId);
    if (!fresh) return;
    if (fresh.status === 'pending_payment') {
      window.alert('Pembayaran belum kami terima. Selesaikan pembayaran lalu coba lagi.');
      return;
    }
    set((state) => ({
      activeBooking: fresh,
      userBookings: state.userBookings.map((b) => (b.dbId === fresh.dbId ? fresh : b)),
      activeScreen: fresh.status === 'cancelled' || fresh.status === 'expired' ? 'payment-failed' : 'payment-success'
    }));
  },

  cancelActiveBooking: () => get().cancelBookingById(),

  cancelBookingById: async (bookingId) => {
    const user = get().currentUser;
    const target = bookingId
      ? get().userBookings.find((b) => b.id === bookingId)
      : get().activeBooking;
    if (!target?.dbId) { set({ isCancelModalOpen: false }); return; }

    if (target.dbId.startsWith('local-') || (user && !isUuid(user.id))) {
      const refund = calculateRefundBreakdown(target.date, target.totalAmount, target.status);
      const updated = updateLocalBooking(target.dbId, (b) => ({ ...b, status: 'cancelled' }));
      if (updated) {
        if (user?.role === 'pemandu' && updated.touristId) {
          pushLocalNotification(updated.touristId, {
            title: 'Booking Dibatalkan Pemandu',
            body: `Permintaan booking "${updated.title}" (${updated.id}) dibatalkan. Dana escrow dikembalikan penuh (Rp ${updated.totalAmount.toLocaleString('id-ID')}).`,
            linkScreen: 'booking-detail'
          });
        } else if (updated.guide?.id) {
          pushLocalNotification(updated.guide.id, {
            title: 'Booking Dibatalkan Wisatawan',
            body: `${updated.touristName || 'Wisatawan'} membatalkan booking "${updated.title}" (${updated.id}). Refund wisatawan: ${refund.refundPercent}% (Rp ${refund.refundAmount.toLocaleString('id-ID')}).`,
            linkScreen: 'guide-dashboard'
          });
        }
        set((state) => ({
          userBookings: state.userBookings.map((b) => (b.id === updated.id ? updated : b)),
          activeBooking: state.activeBooking.id === updated.id ? updated : state.activeBooking,
          isCancelModalOpen: false
        }));
      } else {
        set({ isCancelModalOpen: false });
      }
      return;
    }

    try {
      await cancelBookingRpc(target.dbId);
      const fresh = await fetchBookingByDbId(target.dbId);
      if (fresh) {
        set((state) => ({
          userBookings: state.userBookings.map((b) => (b.dbId === fresh.dbId ? fresh : b)),
          activeBooking: state.activeBooking.dbId === fresh.dbId ? fresh : state.activeBooking,
          isCancelModalOpen: false
        }));
      }
    } catch (err: any) {
      set({ isCancelModalOpen: false });
      window.alert(err.message ?? 'Booking tidak dapat dibatalkan');
    }
  },

  updateUserProfile: (profile) => {
    const user = get().currentUser;
    set((state) => ({ currentUser: state.currentUser ? { ...state.currentUser, ...profile } : null }));
    if (user) void updateProfileRow(user.id, profile).catch((e) => console.error('Gagal menyimpan profil:', e));
  },

  setSmartMatchCriteria: (criteria) => set((state) => ({
    smartMatchCriteria: { ...state.smartMatchCriteria, ...criteria }
  })),

  executeSmartMatch: async () => {
    const { interest, budget, date, manualCity, useGps, participants } = get().smartMatchCriteria;
    syncLocalGuidesToMock();

    // Konversi YYYY-MM-DD ke format tanggal Indonesia ('2 Desember 2026') agar cocok dengan booking.date
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec((date || '').trim());
    const targetDateId = isoMatch
      ? `${parseInt(isoMatch[3], 10)} ${MONTHS_ID[parseInt(isoMatch[2], 10) - 1]} ${isoMatch[1]}`
      : date;

    const cityQuery = !useGps ? (manualCity || '').trim().toLowerCase() : '';
    const interestTokens = (interest || '')
      .toLowerCase()
      .split(/[\s,&]+/)
      .filter((w) => w.length > 2);

    const matchedDests = AVAILABLE_DESTINATIONS.filter((dest) => {
      if (!cityQuery) return true;
      const hay = `${dest.title} ${dest.location} ${dest.category}`.toLowerCase();
      return hay.includes(cityQuery);
    });

    const pax = Math.max(1, participants || 1);
    const results: SmartMatchResult[] = matchedDests
      .map((dest, idx) => {
        const destText = `${dest.title} ${dest.category} ${dest.location} ${dest.description} ${(dest.highlights ?? []).join(' ')}`.toLowerCase();
        const hitCount = interestTokens.filter((t) => destText.includes(t)).length;

        // Hitung jumlah pemandu online & belum dibooking di tanggal target yang melayani destinasi ini
        const availableGuidesCount = MOCK_GUIDES.filter((g) => {
          if (g.isAvailable === false) return false;
          if (g.destinationIds && !g.destinationIds.includes(dest.id)) return false;
          if (targetDateId && isGuideBookedOnDate(g.id, targetDateId)) return false;
          return true;
        }).length;

        const ratingVal = dest.ratingAvg && dest.ratingAvg > 0 ? dest.ratingAvg : 4.5;
        const ratingScore = Math.round((ratingVal / 5) * 25);
        const interestScore = hitCount > 0 ? Math.min(25, 16 + hitCount * 3) : 14;
        const distanceScore = cityQuery ? 15 : 13;
        const estimatedCost = dest.unitPrice * pax;
        const budgetScore = estimatedCost <= budget ? 15 : dest.unitPrice <= budget ? 11 : 6;
        const historyScore = Math.min(10, 5 + Math.floor((dest.reviewsCount || 0) / 10));
        const responseScore = availableGuidesCount > 0 ? 10 : 3;

        const matchScore = Math.min(
          99,
          ratingScore + interestScore + distanceScore + budgetScore + historyScore + responseScore
        );

        const cityUmkm = MOCK_UMKM.find((u) =>
          u.location.toLowerCase().includes(dest.location.split(',')[0].toLowerCase())
        );

        return {
          destination: dest,
          availableGuidesCount,
          matchScore,
          scoringBreakdown: {
            ratingScore,
            interestScore,
            distanceScore,
            budgetScore,
            historyScore,
            responseScore
          },
          recommendedUMKM: cityUmkm || MOCK_UMKM[idx % Math.max(1, MOCK_UMKM.length)]
        } as SmartMatchResult;
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    set({ smartMatchResults: results });
  },

  startBooking: (guide, destination, bundledUMKM = MOCK_UMKM[0]) => {
    // When selecting a guide, the destination is NOT locked and can be changed anytime!
    const targetDest = destination 
      ? (AVAILABLE_DESTINATIONS.find(d => d.id === destination.id) || AVAILABLE_DESTINATIONS[0])
      : AVAILABLE_DESTINATIONS[0];

    const initialBooking: BookingState = {
      id: `BK-${Math.floor(10000 + Math.random() * 90000)}`,
      title: targetDest.title,
      destination: targetDest.location,
      destinationId: targetDest.id,
      destinationImage: targetDest.image,
      unitPrice: targetDest.unitPrice,
      guide,
      coGuides: [],
      guidesCount: 1,
      date: defaultTourDate(),
      participants: 3,
      originalAmount: targetDest.unitPrice * 3,
      discountAmount: 0,
      totalAmount: targetDest.unitPrice * 3,
      paymentMethod: 'QRIS',
      status: 'pending_payment',
      checkInQrCode: `ZHS-QR-BK${Math.floor(1000 + Math.random() * 9000)}`,
      meetingPoint: targetDest.meetingPoints[0]?.name || 'Stasiun Purwakarta',
      bundledUMKM: bundledUMKM || MOCK_UMKM[0],
      selectedTransport: TRANSPORT_OPTIONS[0],
      foodAddOns: [],
      includeTransport: false,
      notes: '',
      createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    };

    const finalized = computeBookingTotals(initialBooking);

    // If user is not logged in: mandate login first before booking confirmation!
    const { currentUser } = get();
    if (!currentUser) {
      set({
        currentDraftBooking: finalized,
        activeBooking: finalized,
        redirectAfterLogin: 'booking-confirm',
        activeScreen: 'login'
      });
      return;
    }

    set({
      currentDraftBooking: finalized,
      activeBooking: finalized,
      redirectAfterLogin: null,
      activeScreen: 'booking-confirm'
    });
  },

  confirmPayment: async (method) => {
    const draft = get().currentDraftBooking || get().activeBooking;
    const user = get().currentUser;
    if (!draft.guide || draft.guide.isAvailable === false) {
      const msg = 'Anda wajib memilih pemandu wisata yang tersedia terlebih dahulu sebelum melanjutkan checkout.';
      set({ bookingError: msg });
      window.alert(msg);
      return;
    }
    if (isGuideBookedOnDate(draft.guide.id, draft.date, draft.id)) {
      const msg = `Pemandu ${draft.guide.name} sudah dibooking pada tanggal ${draft.date}. Hanya pembooking pertama yang dapat memesan tanggal tersebut. Pilih tanggal lain atau ganti pemandu.`;
      set({ bookingError: msg });
      window.alert(msg);
      return;
    }
    set({ bookingBusy: true, bookingError: null });

    if (!isSupabaseConfigured || (user && !isUuid(user.id)) || !isUuid(draft.guide.id)) {
      const bookingId = draft.id && draft.id !== 'BK-BARU' ? draft.id : `BK-${Math.floor(10000 + Math.random() * 90000)}`;
      const paymentExpiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // berlaku 1 jam
      const localBooking: BookingState = {
        ...draft,
        id: bookingId,
        dbId: `local-${bookingId}`,
        touristId: user?.id ?? 'tourist-dummy-01',
        touristName: user?.name ?? 'Wisatawan',
        touristAvatar: user?.avatar,
        paymentMethod: method,
        status: 'pending_payment',
        paymentExpiresAt,
        createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      };
      upsertLocalBooking(localBooking);
      set((state) => ({
        bookingBusy: false,
        paymentInfo: { method, demo: true, expiresAt: paymentExpiresAt },
        currentDraftBooking: null,
        activeBooking: localBooking,
        userBookings: [localBooking, ...state.userBookings.filter((b) => b.id !== localBooking.id)],
        activeScreen: 'payment-qris'
      }));
      return;
    }

    try {
      const created = await createBooking({ ...draft, paymentMethod: method });   // harga dihitung ulang di server
      const mode = await fetchPaymentMode();
      const payment: PaymentInfo = mode === 'demo'
        ? { method, demo: true }                                                 // uji coba: tanpa payment gateway
        : await createPayment(created.dbId!, method);                            // tagihan ke payment gateway
      const booking = { ...created, paymentMethod: method };
      set((state) => ({
        bookingBusy: false,
        paymentInfo: payment,
        currentDraftBooking: null,
        activeBooking: booking,
        userBookings: [booking, ...state.userBookings],
        activeScreen: 'payment-qris'
      }));
      watchBookingPayment(created.dbId!, set);
    } catch (err: any) {
      set({ bookingBusy: false, bookingError: err.message });
      window.alert(`Gagal membuat pesanan: ${err.message}`);
    }
  },

  resumePendingPayment: (bookingId) => {
    const target = get().userBookings.find((b) => b.id === bookingId);
    if (!target) return;
    if (target.paymentExpiresAt && Date.now() > new Date(target.paymentExpiresAt).getTime()) {
      const expired = updateLocalBooking(target.id, (b) => ({
        ...b,
        status: 'expired',
        failureReason: 'Batas waktu pembayaran 1 jam telah habis.'
      })) ?? { ...target, status: 'expired' as const, failureReason: 'Batas waktu pembayaran 1 jam telah habis.' };
      set((state) => ({
        activeBooking: expired,
        userBookings: state.userBookings.map((b) => (b.id === expired.id ? expired : b)),
        activeScreen: 'payment-failed'
      }));
      return;
    }
    if (target.guide?.id && isGuideBookedOnDate(target.guide.id, target.date, target.id)) {
      const reason = `Pembayaran gagal: pemandu ${target.guide.name} sudah dibooking orang lain pada tanggal ${target.date}.`;
      const failed = updateLocalBooking(target.id, (b) => ({
        ...b,
        status: 'cancelled',
        failureReason: reason
      })) ?? { ...target, status: 'cancelled' as const, failureReason: reason };
      set((state) => ({
        activeBooking: failed,
        userBookings: state.userBookings.map((b) => (b.id === failed.id ? failed : b)),
        activeScreen: 'payment-failed'
      }));
      return;
    }
    set({
      activeBooking: target,
      paymentInfo: { method: target.paymentMethod, demo: true, expiresAt: target.paymentExpiresAt },
      activeScreen: 'payment-qris'
    });
  },

  expirePendingBooking: (bookingId) => {
    const updated = updateLocalBooking(bookingId, (b) => ({
      ...b,
      status: 'expired',
      failureReason: b.failureReason || 'Batas waktu pembayaran 1 jam telah habis.'
    }));
    set((state) => ({
      activeBooking: updated ?? { ...state.activeBooking, status: 'expired', failureReason: 'Batas waktu pembayaran 1 jam telah habis.' },
      userBookings: updated ? state.userBookings.map((b) => (b.id === updated.id ? updated : b)) : state.userBookings,
      activeScreen: 'payment-failed'
    }));
  },

  guideConfirmBooking: async (bookingId) => {
    const user = get().currentUser;
    const target = bookingId
      ? get().userBookings.find((b) => b.id === bookingId || b.dbId === bookingId) || get().activeBooking
      : get().activeBooking;
    if (!target.dbId) return;

    if (target.dbId.startsWith('local-') || (user && !isUuid(user.id))) {
      const guideId = target.guide?.id || user?.id || '';
      if (guideId && hasGuideActiveOrderOnDate(guideId, target.date, target.id)) {
        window.alert(`Anda sudah memiliki 1 orderan aktif pada tanggal ${target.date}. Pemandu hanya dapat mengambil 1 orderan di 1 hari yang sama.`);
        return;
      }
      const updated = updateLocalBooking(target.dbId, (b) => ({ ...b, status: 'confirmed_by_guide' }));
      if (updated) {
        if (updated.touristId) {
          pushLocalNotification(updated.touristId, {
            title: 'Booking Dikonfirmasi Pemandu!',
            body: `${user?.name || 'Pemandu'} telah menerima reservasi "${updated.title}" (${updated.id}). E-Tiket QR Anda siap digunakan!`,
            linkScreen: 'booking-detail'
          });
        }
        set((state) => ({
          activeBooking: updated,
          userBookings: state.userBookings.map((b) => (b.id === updated.id ? updated : b))
        }));
      }
      return;
    }

    try {
      await guideConfirmRpc(target.dbId);
      const fresh = await fetchBookingByDbId(target.dbId);
      if (fresh) set((state) => ({
        activeBooking: fresh,
        userBookings: state.userBookings.map((b) => (b.dbId === fresh.dbId ? fresh : b))
      }));
    } catch (err: any) {
      window.alert(err.message ?? 'Gagal mengonfirmasi booking');
    }
  },

  setActiveBookingById: (bookingId) => {
    set((state) => {
      const target = state.userBookings.find(b => b.id === bookingId);
      if (target) {
        return { activeBooking: target };
      }
      return {};
    });
  },

  markTourCompleted: (bookingId) => {
    const user = get().currentUser;
    const targetId = bookingId || get().activeBooking.id;
    const target = get().userBookings.find((b) => b.id === targetId) || get().activeBooking;
    const completedAt = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    if (target?.dbId?.startsWith('local-') || (user && !isUuid(user.id))) {
      if (target.status !== 'completed') {
        const updated = updateLocalBooking(target.id, (b) => ({ ...b, status: 'completed', completedAt }));
        if (updated) {
          const guideId = updated.guide?.id || user?.id;
          const netPayout = calculateGuideNetPayout(updated.totalAmount).netAmount;
          const g = guideId ? releaseLocalEscrowToGuide(guideId, netPayout) : null;
          if (updated.touristId) {
            addLocalPoints(updated.touristId, 50);
            pushLocalNotification(updated.touristId, {
              title: 'Tur Selesai! Beri Ulasan Anda',
              body: `Tur "${updated.title}" telah diselesaikan pemandu. Anda mendapat +50 Poin Loyalitas!`,
              linkScreen: 'review'
            });
          }
          set((state) => ({
            activeBooking: state.activeBooking.id === updated.id ? updated : state.activeBooking,
            userBookings: state.userBookings.map((b) => (b.id === updated.id ? updated : b)),
            guideWithdrawableBalance: g ? g.withdrawableBalance : state.guideWithdrawableBalance
          }));
          return;
        }
      }
    }

    set((state) => ({
      activeBooking: state.activeBooking.id === targetId ? { ...state.activeBooking, completedAt } : state.activeBooking
    }));
  },

  completeTourCheckOut: async (rating, reviewText, bookingId) => {
    const user = get().currentUser;
    const target = bookingId ? get().userBookings.find((b) => b.id === bookingId) : get().activeBooking;
    if (!target?.dbId) return;
    if (target.reviewRating && target.reviewRating > 0) return; // Sudah diulas, tidak bisa mengulas lagi

    if (target.dbId.startsWith('local-') || (user && !isUuid(user.id))) {
      const wasCompleted = target.status === 'completed';
      const completedAt = target.completedAt || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      const updated = updateLocalBooking(target.id, (b) => ({
        ...b,
        status: 'completed',
        completedAt,
        reviewRating: rating,
        reviewComment: reviewText
      }));
      if (updated) {
        if (updated.guide?.id) {
          const netPayout = wasCompleted ? 0 : calculateGuideNetPayout(updated.totalAmount).netAmount;
          releaseLocalEscrowToGuide(
            updated.guide.id,
            netPayout,
            rating,
            updated.destinationId,
            !wasCompleted
          );
          pushLocalNotification(updated.guide.id, {
            title: `Ulasan Baru (${rating}★) dari ${updated.touristName || 'Wisatawan'}`,
            body: reviewText || 'Wisatawan telah menyelesaikan tur dan memberikan penilaian.',
            linkScreen: 'guide-dashboard'
          });
        }
        const pts = user ? addLocalPoints(user.id, 100) : get().pointsBalance;
        set((state) => ({
          activeBooking: updated,
          userBookings: state.userBookings.map((b) => (b.id === updated.id ? updated : b)),
          pointsBalance: pts,
          currentUser: state.currentUser ? { ...state.currentUser, points: pts } : null,
          activeScreen: 'review'
        }));
      }
      return;
    }

    try {
      await completeTourRpc(target.dbId, rating, reviewText); // simpan ulasan, cairkan escrow, tambah poin
      const [fresh, curUser] = [await fetchBookingByDbId(target.dbId), get().currentUser];
      const points = curUser ? await fetchPoints(curUser.id) : get().pointsBalance;
      set((state) => ({
        activeBooking: fresh ?? state.activeBooking,
        userBookings: state.userBookings.map((b) => (b.dbId === target.dbId && fresh ? fresh : b)),
        pointsBalance: points,
        currentUser: state.currentUser ? { ...state.currentUser, points } : null,
        activeScreen: 'review'
      }));
    } catch (err: any) {
      window.alert(err.message ?? 'Gagal menyelesaikan tur');
    }
  },

  openDirectChat: async (bookingId) => {
    const state = get();
    const targetId = bookingId || state.activeBooking?.id || '';
    set({ activeChatBookingId: targetId, activeScreen: 'direct-chat' });
    const booking = state.userBookings.find((b) => b.id === targetId) || state.activeBooking;
    const me = state.currentUser;
    if (!booking?.dbId || !me) return;
    if (booking.dbId.startsWith('local-') || !isUuid(me.id)) {
      const localMsgs = getLocalChatMessages(booking.id);
      set((st) => ({
        directChatMessages: [...st.directChatMessages.filter((m) => m.bookingId !== booking.id), ...localMsgs]
      }));
      return;
    }
    const ctx = chatContext(booking, me);
    try {
      const messages = await fetchChat(booking.dbId, booking.id, ctx);
      set((st) => ({ directChatMessages: [...st.directChatMessages.filter((m) => m.bookingId !== booking.id), ...messages] }));
      stopChatWatcher();
      stopChat = subscribeChat(booking.dbId, booking.id, ctx, (m) =>
        set((st) => (st.directChatMessages.some((x) => x.id === m.id) ? {} : { directChatMessages: [...st.directChatMessages, m] }))
      );
    } catch (err) {
      console.error('Gagal memuat chat:', err);
    }
  },

  setActiveChatBookingId: (bookingId) => set({ activeChatBookingId: bookingId }),

  sendDirectChatMessage: async (bookingId, text) => {
    const { currentUser, userBookings, activeBooking } = get();
    const targetId = bookingId || get().activeChatBookingId || activeBooking.id || '';
    if (!currentUser || !targetId) return;

    const newMsg: DirectChatMessage = {
      id: 'msg-' + Date.now(),
      bookingId: targetId,
      senderRole: (currentUser.role === 'pemandu' ? 'pemandu' : 'wisatawan'),
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      text: text,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
    };

    appendLocalChatMessage(newMsg);
    set((st) => ({
      directChatMessages: [...st.directChatMessages, newMsg]
    }));

    const booking = userBookings.find((b) => b.id === targetId) || activeBooking;
    if (booking?.dbId && booking.dbId.startsWith('local-')) {
      const recipientId = currentUser.role === 'pemandu' ? booking.touristId : booking.guide?.id;
      if (recipientId) {
        pushLocalNotification(recipientId, {
          title: `Pesan Baru dari ${currentUser.name}`,
          body: text,
          linkScreen: 'direct-chat'
        });
      }
      return;
    }

    if (booking?.dbId && isUuid(currentUser.id)) {
      try {
        await sendChat(booking.dbId, currentUser.id, text);
      } catch (err: any) {
        console.warn('Realtime chat error:', err);
      }
    }
  },

  setGuideAvailability: async (next: boolean) => {
    set({ guideAvailability: next });
    const user = get().currentUser;
    if (!user) return;
    if (!isUuid(user.id)) {
      if (!updateLocalGuideState(user.id, { isAvailable: next })) {
        registerLocalGuideAccount({ id: user.id, name: user.name, avatar: user.avatar, isAvailable: next });
      }
      return;
    }
    try {
      const { error } = await supabase.from('guides').update({ is_available: next }).eq('id', user.id);
      if (error) throw error;
      await loadCatalog();
    } catch (err) {
      console.warn('Gagal sinkron status operasional pemandu ke Supabase:', err);
    }
  },

  toggleGuideAvailability: async () => {
    const next = !get().guideAvailability;
    await get().setGuideAvailability(next);
  },

  withdrawGuideBalance: async (amountOverride, bankInfo) => {
    const available = get().guideWithdrawableBalance;
    const amount = amountOverride !== undefined ? amountOverride : available;
    const user = get().currentUser;
    if (amount <= 0 || !user) return { ok: false, error: 'Saldo tidak mencukupi.' };
    if (amount > available) return { ok: false, error: 'Nominal melebihi saldo tersedia.' };

    const bank = bankInfo?.bank?.trim() || 'BCA';
    const account = bankInfo?.account?.trim() || '-';
    const holder = bankInfo?.holder?.trim() || user.name || 'Pemandu ZHS';

    if (!isSupabaseConfigured || !isUuid(user.id)) {
      const next = withdrawLocalGuideBalance(user.id, amount);
      createDemoWithdrawal(user.id, user.name, amount, bank, account, holder);
      set({ guideWithdrawableBalance: next });
      return { ok: true };
    }
    try {
      await requestWithdrawalRpc(amount);
      if (bankInfo) {
        try {
          const { data: rows } = await supabase
            .from('withdrawals')
            .select('id')
            .eq('guide_id', user.id)
            .eq('status', 'requested')
            .order('created_at', { ascending: false })
            .limit(1);
          const latestId = rows?.[0]?.id;
          if (latestId) {
            await supabase
              .from('withdrawals')
              .update({ bank_name: bank, account_number: account, account_holder: holder })
              .eq('id', latestId);
          }
        } catch {
          /* abaikan jika RLS membatasi update kolom bank */
        }
      }
      set({ guideWithdrawableBalance: await fetchWalletBalance(user.id) });
      return { ok: true };
    } catch (err: any) {
      const msg = err?.message ?? 'Penarikan gagal';
      window.alert(msg);
      return { ok: false, error: msg };
    }
  },

  guideValidateQr: async (qrCode) => {
    const user = get().currentUser;
    if (!isSupabaseConfigured || (user && !isUuid(user.id))) {
      const found = findLocalBookingByQr(qrCode, user?.id);
      if (!found) {
        return { success: false, message: 'Kode tiket QR tidak ditemukan atau belum dibayar.' };
      }

      // 1) Jika sudah selesai, tidak bisa dipindai ulang
      if (found.status === 'completed') {
        return { success: false, message: 'E-Tiket ini sudah selesai (Check-Out sudah dilakukan).' };
      }

      // 2) Jika status sedang berjalan (in_tour) -> lakukan CHECK-OUT otomatis menjadi 'completed'
      if (found.status === 'in_tour') {
        const completedAt = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const updated = updateLocalBooking(found.id, (b) => ({
          ...b,
          status: 'completed',
          completedAt
        }));
        if (updated) {
          const guideId = updated.guide?.id || user?.id;
          const netPayout = calculateGuideNetPayout(updated.totalAmount).netAmount;
          const g = guideId
            ? releaseLocalEscrowToGuide(guideId, netPayout, undefined, updated.destinationId, true)
            : null;
          if (updated.touristId) {
            addLocalPoints(updated.touristId, 50);
            pushLocalNotification(updated.touristId, {
              title: 'Tur Telah Selesai! Silakan Beri Rating',
              body: `Pemandu telah memindai E-Tiket Check-Out (${updated.checkInQrCode}) untuk "${updated.title}". Anda mendapat +50 Poin! Silakan beri rating pemandu.`,
              linkScreen: 'review'
            });
          }
          set((state) => ({
            activeBooking: updated,
            userBookings: state.userBookings.some((b) => b.id === updated.id)
              ? state.userBookings.map((b) => (b.id === updated.id ? updated : b))
              : [updated, ...state.userBookings],
            guideWithdrawableBalance: g ? g.withdrawableBalance : state.guideWithdrawableBalance
          }));
        }
        return {
          success: true,
          message: `Check-Out Berhasil! Tur ${found.id} kini berstatus 'Telah Selesai' dan dana escrow dicairkan ke saldo Anda.`
        };
      }

      // 3) Jika status confirmed_by_guide / escrow_locked -> lakukan CHECK-IN otomatis menjadi 'in_tour'
      const updated = updateLocalBooking(found.id, (b) => ({ ...b, status: 'in_tour' }));
      if (updated) {
        if (updated.touristId) {
          pushLocalNotification(updated.touristId, {
            title: 'Tur Sedang Berjalan! Check-In QR Berhasil',
            body: `Pemandu telah memvalidasi E-Tiket Check-In (${updated.checkInQrCode}) untuk "${updated.title}". Status tur Anda sekarang: Sedang Berjalan.`,
            linkScreen: 'live-tour'
          });
        }
        set((state) => ({
          activeBooking: updated,
          userBookings: state.userBookings.some((b) => b.id === updated.id)
            ? state.userBookings.map((b) => (b.id === updated.id ? updated : b))
            : [updated, ...state.userBookings]
        }));
      }
      return {
        success: true,
        message: `Check-In Berhasil! E-Tiket ${found.checkInQrCode} valid. Status diubah menjadi 'Sedang Berjalan'.`
      };
    }

    try {
      const bookingId = await guideStartTourRpc(qrCode.trim());
      const fresh = await fetchBookingByDbId(bookingId);
      if (fresh) set((state) => ({
        activeBooking: fresh,
        userBookings: state.userBookings.some((b) => b.dbId === fresh.dbId)
          ? state.userBookings.map((b) => (b.dbId === fresh.dbId ? fresh : b))
          : [fresh, ...state.userBookings]
      }));
      return { success: true, message: `Berhasil! E-Tiket valid. Status diubah menjadi 'Sedang Berlangsung (In Tour)'.` };
    } catch {
      return { success: false, message: 'Kode tiket QR tidak ditemukan atau tidak aktif di sistem ZHS.' };
    }
  },

  guideManagedDestinations: [],

  setGuideManagedDestinations: async (destIds) => {
    set({ guideManagedDestinations: destIds });
    const user = get().currentUser;
    if (!user) return;
    if (!isUuid(user.id)) {
      if (!updateLocalGuideState(user.id, { destinationIds: destIds })) {
        registerLocalGuideAccount({ id: user.id, name: user.name, avatar: user.avatar, destinationIds: destIds });
      }
      return;
    }
    try {
      await saveGuideDestinations(user.id, destIds);
      await loadCatalog();
    } catch (e) {
      console.error('Gagal menyimpan destinasi:', e);
    }
  },

  updateGuidePricingSettings: async (pricePerDay, location, maxPax) => {
    const user = get().currentUser;
    if (!user) return;
    if (!updateLocalGuideState(user.id, { pricePerDay, location, maxPax })) {
      registerLocalGuideAccount({ id: user.id, name: user.name, avatar: user.avatar, pricePerDay, location, maxPax });
    }
    if (!isUuid(user.id)) return;
    try {
      await supabase.from('guides').update({ price_per_day: pricePerDay, base_location: location }).eq('id', user.id);
    } catch (e) {
      console.error('Gagal menyimpan pengaturan tarif:', e);
    }
  },

  refreshLocalSync: async () => {
    await syncFromServerBridge();
    const user = get().currentUser;
    if (!user) return;
    if (isUuid(user.id)) {
      const [remoteBookings, localBookings] = await Promise.all([
        fetchMyBookings(user.id, user.role).catch(() => [] as BookingState[]),
        Promise.resolve(getLocalBookingsForUser(user.id, user.role))
      ]);
      const remoteIds = new Set(remoteBookings.map((b) => b.id));
      const mergedBookings = [
        ...remoteBookings,
        ...localBookings.filter((lb) => !remoteIds.has(lb.id))
      ];
      const chatTargetId = get().activeChatBookingId || get().activeBooking?.id;
      const targetBooking = mergedBookings.find((b) => b.id === chatTargetId) || get().activeBooking;
      let latestChat = get().directChatMessages;
      if (targetBooking?.dbId && isUuid(targetBooking.dbId)) {
        const remoteMsgs = await fetchChat(
          targetBooking.dbId,
          targetBooking.id,
          {
            me: user.id,
            myRole: user.role === 'pemandu' ? 'pemandu' : 'wisatawan',
            names: {
              me: user.name,
              other: user.role === 'pemandu' ? (targetBooking.touristName ?? 'Wisatawan') : (targetBooking.guide?.name ?? 'Pemandu')
            },
            avatars: {
              me: user.avatar || '',
              other: user.role === 'pemandu' ? (targetBooking.touristAvatar || '') : (targetBooking.guide?.avatar || '')
            }
          }
        ).catch(() => null);
        if (remoteMsgs) {
          const otherMsgs = latestChat.filter((m) => m.bookingId !== targetBooking.id);
          latestChat = [...otherMsgs, ...remoteMsgs];
        }
      }
      const localChat = getLocalChatMessages();
      const msgIds = new Set(latestChat.map((m) => m.id));
      const mergedChat = [...latestChat, ...localChat.filter((m) => !msgIds.has(m.id))];
      const guideBalance = user.role === 'pemandu'
        ? await fetchWalletBalance(user.id).catch(() => get().guideWithdrawableBalance)
        : get().guideWithdrawableBalance;

      set((state) => ({
        userBookings: mergedBookings,
        activeBooking: mergedBookings.find((b) => b.id === state.activeBooking.id) ?? state.activeBooking,
        guideWithdrawableBalance: guideBalance,
        directChatMessages: mergedChat
      }));
      return;
    }
    const bookings = getLocalBookingsForUser(user.id, user.role);
    const notifications = getLocalNotifications(user.id);
    const chatMessages = getLocalChatMessages();
    if (user.role === 'pemandu') {
      const gState = getLocalGuideState(user.id);
      set((state) => ({
        userBookings: bookings,
        activeBooking: bookings.find((b) => b.id === state.activeBooking.id) ?? state.activeBooking,
        guideWithdrawableBalance: gState?.withdrawableBalance ?? state.guideWithdrawableBalance,
        notifications,
        directChatMessages: chatMessages
      }));
    } else {
      const pts = getLocalPoints(user.id);
      set((state) => ({
        userBookings: bookings,
        activeBooking: bookings.find((b) => b.id === state.activeBooking.id) ?? state.activeBooking,
        pointsBalance: pts,
        notifications,
        directChatMessages: chatMessages
      }));
    }
  }
}));
