import { MOCK_GUIDES, type Guide } from '../data/mockData';
import { AVAILABLE_DESTINATIONS } from '../data/bookingExtras';
import type { BookingState, DirectChatMessage } from '../store/useAppStore';
import type { AdminTicket, AppNotification, SupportMessage, SupportTicket } from './tourismService';

export interface LocalWithdrawal {
  id: string;
  guide_id: string;
  guide_name: string;
  amount: number;
  bank_name: string;
  account_holder: string;
  account_number: string;
  status: 'requested' | 'processed' | 'rejected';
  created_at: string;
  processed_at: string | null;
  admin_note: string | null;
}
import { parseQrPayload } from '../lib/qrToken';
import { calculateGuideNetPayout } from '../lib/businessRules';

const STORAGE_KEY = 'zhs_demo_shared_v1';

export const isUuid = (id?: string | null): boolean =>
  !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export interface DestinationGuideStat {
  rating: number;
  reviewsCount: number;
  completedTours: number;
}

export interface LocalGuideEntry extends Guide {
  withdrawableBalance: number;
  balanceReconciled?: boolean;
  destinationStats?: Record<string, DestinationGuideStat>;
}

interface LocalSharedDb {
  guides: LocalGuideEntry[];
  bookings: BookingState[];
  chatMessages: DirectChatMessage[];
  notifications: Record<string, AppNotification[]>;
  points: Record<string, number>;
  supportTickets?: AdminTicket[];
  supportMessages?: SupportMessage[];
  withdrawals?: LocalWithdrawal[];
}

const DEFAULT_GUIDE: LocalGuideEntry = {
  id: 'guide-dummy-01',
  destinationIds: ['situ-buleud', 'pasir-langlang', 'curug-tilu', 'gracia-spa'],
  name: 'Kang Asep Somantri, S.Pd',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  rating: 0,
  reviewsCount: 0,
  verified: true,
  isAvailable: true,
  badgeVerified: true,
  specialties: ['Budaya & Sejarah', 'Wisata Alam', 'Curug & Hidden Spot'],
  languages: ['Indonesia', 'Sunda', 'Inggris'],
  pricePerDay: 350000,
  maxPax: 10,
  location: 'Purwakarta, Subang & Bandung Barat',
  responseRate: 0,
  completedTours: 0,
  joinedAt: 'Desember 2026',
  bio: 'Mitra pemandu resmi bersertifikat BNSP untuk wilayah Purwakarta, Subang, dan Bandung Barat.',
  certifications: ['Lisensi BNSP #ID-BNSP-889', 'Mitra Terverifikasi ZHS'],
  withdrawableBalance: 0
};

const emptyDb = (): LocalSharedDb => ({
  guides: [{
    ...DEFAULT_GUIDE,
    destinationIds: AVAILABLE_DESTINATIONS.length > 0
      ? AVAILABLE_DESTINATIONS.map((d) => d.id)
      : DEFAULT_GUIDE.destinationIds
  }],
  bookings: [],
  chatMessages: [],
  notifications: {},
  points: {},
  supportTickets: [],
  supportMessages: [],
  withdrawals: []
});

function readDb(): LocalSharedDb {
  if (typeof window === 'undefined') return emptyDb();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<LocalSharedDb>;
    const guides = Array.isArray(parsed.guides) && parsed.guides.length > 0 ? parsed.guides : [{ ...DEFAULT_GUIDE }];
    const now = Date.now();
    let expiredChanged = false;
    const bookings = (Array.isArray(parsed.bookings) ? parsed.bookings : []).map((b) => {
      if (
        b.status === 'pending_payment' &&
        b.paymentExpiresAt &&
        now > new Date(b.paymentExpiresAt).getTime()
      ) {
        expiredChanged = true;
        return {
          ...b,
          status: 'expired' as const,
          failureReason: b.failureReason || 'Batas waktu pembayaran 1 jam telah habis.'
        };
      }
      return b;
    });
    const result: LocalSharedDb = {
      guides,
      bookings,
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      notifications: parsed.notifications && typeof parsed.notifications === 'object' ? parsed.notifications : {},
      points: parsed.points && typeof parsed.points === 'object' ? parsed.points : {},
      supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : [],
      supportMessages: Array.isArray(parsed.supportMessages) ? parsed.supportMessages : [],
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : []
    };
    if (expiredChanged) {
      writeDb(result, false);
    }
    return result;
  } catch {
    return emptyDb();
  }
}

function notifyDemoBridgeListeners(): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('zhs_demo_sync');
      ch.postMessage({ type: 'updated', ts: Date.now() });
      ch.close();
    }
  } catch {
    /* abaikan */
  }
}

export function subscribeDemoBridge(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let ch: BroadcastChannel | null = null;
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('zhs_demo_sync');
      ch.onmessage = () => onChange();
    }
  } catch {
    /* abaikan */
  }
  return () => {
    window.removeEventListener('storage', onStorage);
    ch?.close();
  };
}

function writeDb(db: LocalSharedDb, syncServer = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* abaikan jika storage penuh */
  }
  if (syncServer) {
    notifyDemoBridgeListeners();
    void fetch('/api/demo-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ db })
    }).catch(() => undefined);
  }
}

function bookingStatusRank(status?: string): number {
  switch (status) {
    case 'pending_payment': return 1;
    case 'escrow_locked': return 2;
    case 'confirmed_by_guide': return 3;
    case 'in_tour': return 4;
    case 'completed':
    case 'cancelled':
    case 'expired':
    case 'disputed':
      return 5;
    default:
      return 0;
  }
}

function mergeBookingEntries(serverList: BookingState[] = [], localList: BookingState[] = []): { merged: BookingState[]; localAhead: boolean } {
  const map = new Map<string, BookingState>();
  let localAhead = false;
  for (const b of serverList) {
    if (b?.id) map.set(b.id, b);
  }
  for (const lb of localList) {
    if (!lb?.id) continue;
    const sb = map.get(lb.id);
    if (!sb) {
      map.set(lb.id, lb);
      localAhead = true;
      continue;
    }
    const rServer = bookingStatusRank(sb.status);
    const rLocal = bookingStatusRank(lb.status);
    const localHasReview = Boolean(lb.reviewRating && !sb.reviewRating);
    if (rLocal > rServer || (rLocal === rServer && localHasReview)) {
      localAhead = true;
      map.set(lb.id, {
        ...sb,
        ...lb,
        reviewRating: lb.reviewRating ?? sb.reviewRating,
        reviewComment: lb.reviewComment ?? sb.reviewComment,
        completedAt: lb.completedAt ?? sb.completedAt,
        noShowReported: Boolean(sb.noShowReported || lb.noShowReported),
        noShowReportedAt: lb.noShowReportedAt ?? sb.noShowReportedAt
      });
    } else {
      map.set(lb.id, {
        ...lb,
        ...sb,
        reviewRating: sb.reviewRating ?? lb.reviewRating,
        reviewComment: sb.reviewComment ?? lb.reviewComment,
        completedAt: sb.completedAt ?? lb.completedAt,
        noShowReported: Boolean(sb.noShowReported || lb.noShowReported),
        noShowReportedAt: sb.noShowReportedAt ?? lb.noShowReportedAt
      });
    }
  }
  return { merged: Array.from(map.values()), localAhead };
}

/** Tarik state terbaru dari server (/api/demo-sync) agar dua profil/browser berbeda tetap tersinkron. */
export async function syncFromServerBridge(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/demo-sync', { cache: 'no-store' });
    if (!res.ok) return false;
    const json = await res.json();
    if (json?.db && typeof json.db === 'object') {
      const localDb = readDb();
      const serverDb = json.db as LocalSharedDb;
      const ticketMap = new Map<string, AdminTicket>();
      for (const t of localDb.supportTickets ?? []) ticketMap.set(t.id, t);
      for (const t of serverDb.supportTickets ?? []) {
        const prev = ticketMap.get(t.id);
        if (!prev || new Date(t.updatedAt).getTime() >= new Date(prev.updatedAt).getTime()) {
          ticketMap.set(t.id, t);
        }
      }
      const msgMap = new Map<string, SupportMessage>();
      for (const m of localDb.supportMessages ?? []) msgMap.set(m.id, m);
      for (const m of serverDb.supportMessages ?? []) msgMap.set(m.id, m);

      const wdMap = new Map<string, LocalWithdrawal>();
      for (const w of localDb.withdrawals ?? []) wdMap.set(w.id, w);
      for (const w of serverDb.withdrawals ?? []) {
        const prev = wdMap.get(w.id);
        if (!prev || (prev.status === 'requested' && w.status !== 'requested')) {
          wdMap.set(w.id, w);
        }
      }

      const localExtraWd = (localDb.withdrawals ?? []).some(
        (lw) => !(serverDb.withdrawals ?? []).some((sw) => sw.id === lw.id)
      );
      const { merged: mergedBookings, localAhead: localBookingsAhead } = mergeBookingEntries(
        serverDb.bookings ?? [],
        localDb.bookings ?? []
      );

      const merged: LocalSharedDb = {
        ...serverDb,
        bookings: mergedBookings,
        supportTickets: Array.from(ticketMap.values()),
        supportMessages: Array.from(msgMap.values()),
        withdrawals: Array.from(wdMap.values()).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      };
      writeDb(merged, localExtraWd || localBookingsAhead);
      syncLocalGuidesToMock();
      return true;
    } else {
      const localDb = readDb();
      if ((localDb.withdrawals?.length ?? 0) > 0 || (localDb.bookings?.length ?? 0) > 0 || (localDb.supportTickets?.length ?? 0) > 0) {
        writeDb(localDb, true);
      }
    }
  } catch {
    /* abaikan jika offline */
  }
  return false;
}

/** Sinkronkan daftar pemandu lokal/terdaftar ke array MOCK_GUIDES. Untuk pemandu Supabase (UUID) yang sudah dimuat oleh loadCatalog, data Supabase tetap menjadi sumber utama agar status online & destinasi selalu terbaru. */
export function syncLocalGuidesToMock(): Guide[] {
  const db = readDb();
  const remoteUuidMap = new Map(MOCK_GUIDES.filter((g) => isUuid(g.id)).map((g) => [g.id, g]));
  const localMapped: Guide[] = db.guides
    .filter((g) => !remoteUuidMap.has(g.id))
    .map(({ withdrawableBalance: _wb, ...g }) => g);
  const localIds = new Set(localMapped.map((g) => g.id));
  const externalGuides = MOCK_GUIDES.filter((g) => !localIds.has(g.id));
  MOCK_GUIDES.splice(0, MOCK_GUIDES.length, ...externalGuides, ...localMapped);
  return MOCK_GUIDES;
}

export function getLocalGuides(): LocalGuideEntry[] {
  return readDb().guides;
}

export function getLocalGuideState(guideId: string): LocalGuideEntry | undefined {
  const db = readDb();
  const idx = db.guides.findIndex((g) => g.id === guideId);
  if (idx === -1) return undefined;
  const g = db.guides[idx];
  if (g.withdrawableBalance === 0 && !g.balanceReconciled) {
    const completed = (db.bookings ?? []).filter((b) => b.guide?.id === guideId && b.status === 'completed');
    const guideWds = (db.withdrawals ?? []).filter((w) => w.guide_id === guideId && w.status !== 'rejected');
    if (completed.length > 0 && guideWds.length > 0) {
      const totalEarned = completed.reduce((sum, b) => sum + calculateGuideNetPayout(b.totalAmount).netAmount, 0);
      const totalWithdrawn = guideWds.reduce((sum, w) => sum + Math.max(0, w.amount), 0);
      if (totalEarned > totalWithdrawn) {
        db.guides[idx] = {
          ...g,
          withdrawableBalance: totalEarned - totalWithdrawn,
          balanceReconciled: true
        };
        writeDb(db);
        return db.guides[idx];
      }
    }
  }
  return g;
}

export function registerLocalGuideAccount(guide: Partial<LocalGuideEntry> & { id: string; name: string }): LocalGuideEntry {
  const db = readDb();
  const existing = db.guides.find((g) => g.id === guide.id);
  if (existing) {
    Object.assign(existing, guide);
    writeDb(db);
    syncLocalGuidesToMock();
    return existing;
  }
  const entry: LocalGuideEntry = {
    id: guide.id,
    destinationIds: guide.destinationIds ?? ['situ-buleud', 'pasir-langlang', 'curug-tilu', 'gracia-spa'],
    name: guide.name,
    avatar: guide.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    rating: 0,
    reviewsCount: 0,
    verified: guide.verified ?? true,
    isAvailable: guide.isAvailable ?? true,
    badgeVerified: guide.badgeVerified ?? true,
    specialties: guide.specialties ?? ['Budaya & Sejarah', 'Wisata Alam'],
    languages: guide.languages ?? ['Indonesia'],
    pricePerDay: guide.pricePerDay ?? 300000,
    maxPax: guide.maxPax ?? 10,
    location: guide.location ?? 'Purwakarta & Sekitarnya',
    responseRate: 0,
    completedTours: 0,
    joinedAt: guide.joinedAt ?? 'Desember 2026',
    bio: guide.bio ?? 'Mitra pemandu terverifikasi Zamzam Hidden Spot.',
    certifications: guide.certifications ?? ['Mitra Terverifikasi ZHS'],
    withdrawableBalance: 0
  };
  db.guides.push(entry);
  writeDb(db);
  syncLocalGuidesToMock();
  return entry;
}

export function updateLocalGuideState(guideId: string, patch: Partial<LocalGuideEntry>): LocalGuideEntry | null {
  const db = readDb();
  const idx = db.guides.findIndex((g) => g.id === guideId);
  if (idx === -1) return null;
  db.guides[idx] = { ...db.guides[idx], ...patch };
  writeDb(db);
  syncLocalGuidesToMock();
  return db.guides[idx];
}

export function getLocalBookingsForUser(userId: string, role: string): BookingState[] {
  const db = readDb();
  if (role === 'pemandu') {
    return db.bookings.filter((b) => b.guide?.id === userId && b.status !== 'pending_payment');
  }
  return db.bookings.filter((b) => b.touristId === userId);
}

export function upsertLocalBooking(booking: BookingState): BookingState {
  const db = readDb();
  const idx = db.bookings.findIndex((b) => b.id === booking.id || (booking.dbId && b.dbId === booking.dbId));
  if (idx >= 0) {
    db.bookings[idx] = booking;
  } else {
    db.bookings.unshift(booking);
  }
  writeDb(db);
  return booking;
}

export function updateLocalBooking(
  bookingId: string,
  updater: (b: BookingState) => BookingState
): BookingState | null {
  const db = readDb();
  const idx = db.bookings.findIndex((b) => b.id === bookingId || b.dbId === bookingId);
  if (idx === -1) return null;
  const next = updater(db.bookings[idx]);
  db.bookings[idx] = next;
  writeDb(db);
  return next;
}

export function findLocalBookingByQr(qrCode: string, guideId?: string): BookingState | null {
  const parsed = parseQrPayload(qrCode);
  const cleanCode = parsed.code.trim().toUpperCase();
  const cleanBookingId = parsed.bookingId?.trim().toUpperCase();
  const db = readDb();
  return (
    db.bookings.find(
      (b) =>
        (b.checkInQrCode.toUpperCase() === cleanCode || (cleanBookingId && b.id.toUpperCase() === cleanBookingId)) &&
        (!guideId || b.guide?.id === guideId) &&
        (b.status === 'confirmed_by_guide' || b.status === 'escrow_locked' || b.status === 'in_tour' || b.status === 'completed')
    ) ?? null
  );
}

const LOCKED_BOOKING_STATUSES = new Set(['escrow_locked', 'confirmed_by_guide', 'in_tour']);

/** Cek apakah pemandu sudah dibooking oleh wisatawan lain pada tanggal tersebut (first-come, first-served). */
export function isGuideBookedOnDate(guideId: string, date: string, excludeBookingId?: string): BookingState | null {
  if (!guideId || !date) return null;
  const db = readDb();
  return (
    db.bookings.find(
      (b) =>
        b.guide?.id === guideId &&
        b.date === date &&
        b.id !== excludeBookingId &&
        LOCKED_BOOKING_STATUSES.has(b.status)
    ) ?? null
  );
}

/** Daftar tanggal yang sudah terkunci untuk pemandu tertentu. */
export function getBookedDatesForGuide(guideId: string): string[] {
  if (!guideId) return [];
  const db = readDb();
  return Array.from(
    new Set(
      db.bookings
        .filter((b) => b.guide?.id === guideId && LOCKED_BOOKING_STATUSES.has(b.status))
        .map((b) => b.date)
    )
  );
}

/** Cek apakah pemandu sudah memiliki 1 orderan aktif (dikonfirmasi / berjalan) di hari yang sama. */
export function hasGuideActiveOrderOnDate(
  guideId: string,
  date: string,
  excludeBookingId?: string
): BookingState | null {
  if (!guideId || !date) return null;
  const db = readDb();
  return (
    db.bookings.find(
      (b) =>
        b.guide?.id === guideId &&
        b.date === date &&
        b.id !== excludeBookingId &&
        (b.status === 'confirmed_by_guide' || b.status === 'in_tour')
    ) ?? null
  );
}

/** Gagalkan otomatis semua booking pending_payment milik user lain di tanggal & pemandu yang sama saat ada yang membayar duluan. */
export function failCompetingPendingBookings(
  guideId: string,
  date: string,
  winnerBookingId: string
): number {
  if (!guideId || !date) return 0;
  const db = readDb();
  const reason = `Pembayaran gagal otomatis: pemandu sudah dibooking oleh wisatawan lain pada tanggal ${date}.`;
  let count = 0;
  db.bookings = db.bookings.map((b) => {
    if (
      b.id !== winnerBookingId &&
      b.guide?.id === guideId &&
      b.date === date &&
      b.status === 'pending_payment'
    ) {
      count += 1;
      if (b.touristId) {
        const list = db.notifications[b.touristId] ?? [];
        db.notifications[b.touristId] = [
          {
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: 'Pembayaran Gagal — Jadwal Sudah Terisi',
            body: `Booking "${b.title}" (${b.id}) pada ${date} dibatalkan otomatis karena pemandu sudah dibooking dan dibayar wisatawan lain lebih dulu.`,
            linkScreen: 'booking-detail',
            refId: null,
            isRead: false,
            createdAt: new Date().toISOString()
          },
          ...list
        ].slice(0, 50);
      }
      return { ...b, status: 'cancelled' as const, failureReason: reason };
    }
    return b;
  });
  if (count > 0) writeDb(db);
  return count;
}

export function getLocalChatMessages(bookingId?: string): DirectChatMessage[] {
  const db = readDb();
  if (!bookingId) return db.chatMessages;
  return db.chatMessages.filter((m) => m.bookingId === bookingId);
}

export function appendLocalChatMessage(msg: DirectChatMessage): void {
  const db = readDb();
  if (!db.chatMessages.some((m) => m.id === msg.id)) {
    db.chatMessages.push(msg);
    writeDb(db);
  }
}

export function getLocalNotifications(userId: string): AppNotification[] {
  const db = readDb();
  return db.notifications[userId] ?? [];
}

export function pushLocalNotification(
  userId: string,
  notif: { title: string; body: string; linkScreen?: string }
): AppNotification {
  const db = readDb();
  const list = db.notifications[userId] ?? [];
  const item: AppNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: notif.title,
    body: notif.body,
    linkScreen: notif.linkScreen ?? null,
    refId: null,
    isRead: false,
    createdAt: new Date().toISOString()
  };
  db.notifications[userId] = [item, ...list].slice(0, 50);
  writeDb(db);
  return item;
}

export function markAllLocalNotificationsRead(userId: string): void {
  const db = readDb();
  const list = db.notifications[userId] ?? [];
  db.notifications[userId] = list.map((n) => ({ ...n, isRead: true }));
  writeDb(db);
}

export function getLocalPoints(userId: string): number {
  return readDb().points[userId] ?? 0;
}

export function addLocalPoints(userId: string, delta: number): number {
  const db = readDb();
  const next = Math.max(0, (db.points[userId] ?? 0) + delta);
  db.points[userId] = next;
  writeDb(db);
  return next;
}

/** Hitung ulang statistik pemandu (termasuk per-destinasi) & cairkan dana escrow ke saldo pemandu saat tur selesai / diulas. */
export function releaseLocalEscrowToGuide(
  guideId: string,
  amount: number,
  rating?: number,
  destinationId?: string,
  countTour = true
): LocalGuideEntry | null {
  const db = readDb();
  const idx = db.guides.findIndex((g) => g.id === guideId);
  if (idx === -1) return null;
  const g = db.guides[idx];
  const prevCount = g.reviewsCount;
  const newReviewsCount = rating && rating > 0 ? prevCount + 1 : prevCount;
  const newRating =
    rating && rating > 0
      ? Number((((g.rating * prevCount) + rating) / newReviewsCount).toFixed(2))
      : g.rating;

  const destStats = { ...(g.destinationStats ?? {}) };
  if (destinationId) {
    const prevDest = destStats[destinationId] ?? { rating: 0, reviewsCount: 0, completedTours: 0 };
    const nextDestRevCount = rating && rating > 0 ? prevDest.reviewsCount + 1 : prevDest.reviewsCount;
    const nextDestRating =
      rating && rating > 0
        ? Number((((prevDest.rating * prevDest.reviewsCount) + rating) / nextDestRevCount).toFixed(2))
        : prevDest.rating;
    destStats[destinationId] = {
      rating: nextDestRating,
      reviewsCount: nextDestRevCount,
      completedTours: countTour ? prevDest.completedTours + 1 : prevDest.completedTours
    };
  }

  const guideBookings = db.bookings.filter((b) => b.guide?.id === guideId && b.status !== 'pending_payment');
  const responded = guideBookings.filter((b) => b.status !== 'escrow_locked').length;
  const responseRate = guideBookings.length > 0 ? Math.round((responded / guideBookings.length) * 100) : 0;

  db.guides[idx] = {
    ...g,
    withdrawableBalance: g.withdrawableBalance + Math.max(0, amount),
    completedTours: countTour ? g.completedTours + 1 : g.completedTours,
    reviewsCount: newReviewsCount,
    rating: newRating,
    responseRate,
    destinationStats: destStats
  };
  writeDb(db);
  syncLocalGuidesToMock();
  return db.guides[idx];
}

export function withdrawLocalGuideBalance(guideId: string, amount?: number): number {
  const db = readDb();
  const idx = db.guides.findIndex((g) => g.id === guideId);
  if (idx === -1) return 0;
  const current = db.guides[idx].withdrawableBalance;
  const deduct = amount !== undefined && Number.isFinite(amount) ? Math.min(current, Math.max(0, amount)) : current;
  const next = Math.max(0, current - deduct);
  db.guides[idx].withdrawableBalance = next;
  db.guides[idx].balanceReconciled = true;
  writeDb(db);
  return next;
}

export interface GuideTestimonial {
  id: string;
  touristName: string;
  touristAvatar: string;
  destinationTitle: string;
  rating: number;
  comment: string;
  completedAt: string;
}

/** Ambil daftar ulasan/testimoni nyata dari wisatawan yang telah menyelesaikan tur bersama pemandu ini. */
export function getGuideTestimonials(guideId: string): GuideTestimonial[] {
  if (!guideId) return [];
  const db = readDb();
  return db.bookings
    .filter(
      (b) =>
        b.guide?.id === guideId &&
        b.status === 'completed' &&
        (typeof b.reviewRating === 'number' || (b.reviewComment && b.reviewComment.trim().length > 0))
    )
    .map((b) => ({
      id: b.id,
      touristName: b.touristName || 'Wisatawan Terverifikasi',
      touristAvatar:
        b.touristAvatar ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      destinationTitle: b.title,
      rating: b.reviewRating || 5,
      comment: b.reviewComment || 'Tur berjalan lancar dan menyenangkan.',
      completedAt: b.completedAt || b.date
    }));
}

export const isDemoTicketId = (ticketId?: string | null): boolean =>
  Boolean(ticketId && ticketId.startsWith('demo-'));

export function createDemoSupportTicket(
  userId: string,
  userName: string,
  subject: string,
  body: string,
  source: 'help_center' | 'ai_handoff' = 'help_center'
): string {
  const db = readDb();
  const now = new Date().toISOString();
  const id = `demo-${Math.random().toString(36).slice(2, 8).toUpperCase()}${Date.now().toString(36).slice(-2).toUpperCase()}`;
  const ticket: AdminTicket = {
    id,
    userId,
    userName: userName || 'Wisatawan',
    subject: subject.trim().slice(0, 120) || 'Bantuan Live Chat',
    status: 'open',
    source,
    createdAt: now,
    updatedAt: now
  };
  const msg: SupportMessage = {
    id: `demo-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ticketId: id,
    senderId: userId,
    body: body.trim().slice(0, 4000),
    createdAt: now
  };
  db.supportTickets = [ticket, ...(db.supportTickets ?? [])];
  db.supportMessages = [...(db.supportMessages ?? []), msg];
  writeDb(db);
  return id;
}

export function fetchDemoTicketsForUser(userId: string): SupportTicket[] {
  const db = readDb();
  return (db.supportTickets ?? [])
    .filter((t) => t.userId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function fetchAllDemoTicketsForAdmin(): AdminTicket[] {
  const db = readDb();
  return [...(db.supportTickets ?? [])].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function fetchDemoTicketMessages(ticketId: string): SupportMessage[] {
  const db = readDb();
  return (db.supportMessages ?? [])
    .filter((m) => m.ticketId === ticketId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export function sendDemoTicketMessage(
  ticketId: string,
  senderId: string,
  body: string,
  isAdmin = false
): SupportMessage {
  const db = readDb();
  const now = new Date().toISOString();
  const msg: SupportMessage = {
    id: `demo-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ticketId,
    senderId,
    body: body.trim().slice(0, 4000),
    createdAt: now
  };
  db.supportMessages = [...(db.supportMessages ?? []), msg];
  const ticket = (db.supportTickets ?? []).find((t) => t.id === ticketId);
  if (ticket) {
    ticket.updatedAt = now;
    if (ticket.status !== 'closed') {
      ticket.status = isAdmin ? 'answered' : 'open';
    }
    if (isAdmin) {
      pushLocalNotification(ticket.userId, {
        title: 'Balasan dari Tim Bantuan',
        body: msg.body.slice(0, 120),
        linkScreen: 'admin-chat'
      });
    }
  }
  writeDb(db);
  return msg;
}

export function getLocalBookingsAll(): BookingState[] {
  return readDb().bookings;
}

export function createDemoWithdrawal(
  guideId: string,
  guideName: string,
  amount: number,
  bankName: string,
  accountNumber: string,
  accountHolder: string
): LocalWithdrawal {
  const db = readDb();
  const entry: LocalWithdrawal = {
    id: `WD-${Date.now().toString().slice(-6)}`,
    guide_id: guideId,
    guide_name: guideName || 'Pemandu ZHS',
    amount,
    bank_name: bankName,
    account_holder: accountHolder,
    account_number: accountNumber,
    status: 'requested',
    created_at: new Date().toISOString(),
    processed_at: null,
    admin_note: null
  };
  db.withdrawals = [entry, ...(db.withdrawals ?? [])];
  writeDb(db);
  return entry;
}

export function fetchDemoWithdrawals(status = ''): LocalWithdrawal[] {
  const list = readDb().withdrawals ?? [];
  return status ? list.filter((w) => w.status === status) : list;
}

export function ensureDemoWithdrawalExists(entry: LocalWithdrawal): void {
  const db = readDb();
  const exists = (db.withdrawals ?? []).some((w) => w.id === entry.id);
  if (!exists) {
    db.withdrawals = [entry, ...(db.withdrawals ?? [])];
    writeDb(db, true);
  }
}

export function processDemoWithdrawal(id: string, approve: boolean, note?: string): void {
  const db = readDb();
  const item = (db.withdrawals ?? []).find((w) => w.id === id);
  if (item) {
    const wasRequested = item.status === 'requested';
    item.status = approve ? 'processed' : 'rejected';
    item.processed_at = new Date().toISOString();
    item.admin_note = note ?? null;
    if (!approve && wasRequested) {
      const gIdx = db.guides.findIndex((g) => g.id === item.guide_id);
      if (gIdx !== -1) {
        db.guides[gIdx].withdrawableBalance += Math.max(0, item.amount);
      }
    }
    writeDb(db);
    pushLocalNotification(item.guide_id, {
      title: approve ? 'Penarikan Dana Ditransfer' : 'Penarikan Dana Ditolak',
      body: approve
        ? `Permintaan penarikan Rp ${item.amount.toLocaleString('id-ID')} (${item.bank_name}) telah ditransfer oleh Admin.`
        : `Permintaan penarikan Rp ${item.amount.toLocaleString('id-ID')} ditolak${note ? `: ${note}` : '.'} Dana telah dikembalikan ke dompet Anda.`,
      linkScreen: 'guide-dashboard'
    });
  }
}

export function setDemoTicketClosed(ticketId: string, closed: boolean): void {
  const db = readDb();
  const ticket = (db.supportTickets ?? []).find((t) => t.id === ticketId);
  if (ticket) {
    ticket.status = closed ? 'closed' : 'open';
    ticket.updatedAt = new Date().toISOString();
    writeDb(db);
  }
}
