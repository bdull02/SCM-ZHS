/**
 * Generator & parser token QR dinamis E-Tiket ZHS.
 * Payload berotasi setiap 30 detik agar E-Tiket selalu dinamis (anti-screenshot),
 * namun tetap mengenali kode tiket dasar saat divalidasi pemandu.
 */
export function getQrTimeBucket(nowMs = Date.now()): number {
  return Math.floor(nowMs / 30000);
}

export function getQrSecondsRemaining(nowMs = Date.now()): number {
  return 30 - (Math.floor(nowMs / 1000) % 30);
}

export function buildDynamicQrPayload(
  bookingId: string,
  checkInQrCode: string,
  status: string,
  bucket = getQrTimeBucket()
): string {
  const phase = status === 'in_tour' ? 'CHECKOUT' : 'CHECKIN';
  const cleanCode = (checkInQrCode || 'ZHS-QR').trim();
  const cleanId = (bookingId || 'BK').trim();
  return `ZHS|${cleanId}|${cleanCode}|${phase}|${bucket}`;
}

export function parseQrPayload(raw: string): {
  code: string;
  bookingId?: string;
  phase?: 'CHECKIN' | 'CHECKOUT';
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('ZHS|')) {
    const parts = trimmed.split('|');
    if (parts.length >= 4) {
      return {
        bookingId: parts[1],
        code: parts[2],
        phase: parts[3] === 'CHECKOUT' ? 'CHECKOUT' : 'CHECKIN'
      };
    }
  }
  return { code: trimmed };
}
