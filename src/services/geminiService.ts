import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, supabaseUrl } from '../lib/supabase';
import { MOCK_GUIDES, MOCK_UMKM } from '../data/mockData';
import { AVAILABLE_DESTINATIONS, TRANSPORT_OPTIONS } from '../data/bookingExtras';
import { syncLocalGuidesToMock } from './localDemoBridge';

/**
 * Chat AI dipanggil lewat Edge Function `ai-chat`.
 * API key Gemini TIDAK ada di browser: tersimpan sebagai secret di Supabase.
 */
/**
 * Slug fungsi di URL Supabase (…/functions/v1/<slug>). Dashboard Supabase kadang membuat slug acak
 * (mis. "clever-resp…") walau labelnya "ai-chat"; isi NEXT_PUBLIC_AI_FUNCTION dengan slug yang benar.
 */
const AI_FUNCTION = process.env.NEXT_PUBLIC_AI_FUNCTION?.trim() || 'ai-chat';
export interface AiHistoryItem {
  sender: 'user' | 'ai' | 'admin';
  text: string;
}

/** Galat pemanggilan AI. `userMessage` aman ditampilkan ke pengguna; `detail` hanya untuk Console. */
export class AiError extends Error {
  status?: number;
  code: string;
  detail: string;
  userMessage: string;
  constructor(status: number | undefined, detail: string, code?: string) {
    super(`ai-chat gagal (${code ?? status ?? 'tanpa status'}): ${detail}`);
    this.status = status;
    this.code = code ?? String(status ?? 'jaringan');
    this.detail = detail;
    this.userMessage = `Maaf, asisten AI sedang tidak dapat dihubungi. Silakan coba beberapa saat lagi. (kode: ${this.code})`;
  }
}

const HINTS: Record<number, string> = {
  404: 'Fungsi ai-chat belum dideploy ke project Supabase ini (jalankan: supabase functions deploy ai-chat).',
  401: 'Fungsi menolak token (Verify JWT aktif). Deploy ulang dengan config.toml, atau matikan "Verify JWT" untuk ai-chat.',
  500: 'Kesalahan di server fungsi. Biasanya GEMINI_API_KEY belum diatur di Edge Functions > Secrets. Cek Logs fungsi.'
};

/**
 * Dipanggil saat permintaan tidak mendapat jawaban HTTP sama sekali. Browser menyembunyikan penyebabnya
 * (CORS/jaringan tampak sama), jadi kita bedakan lewat dua pemeriksaan ringan.
 */
async function diagnoseFetchFailure(): Promise<{ code: string; hint: string }> {
  if (!isSupabaseConfigured) {
    return {
      code: 'konfigurasi',
      hint: 'NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY tidak terbaca di build ini. Periksa Environment Variables di Vercel (atau .env.local), lalu Redeploy tanpa build cache.'
    };
  }
  const url = `${supabaseUrl}/functions/v1/${AI_FUNCTION}`;
  try {
    const r = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(6000) });
    return {
      code: 'permintaan-ditolak',
      hint: `Fungsi menjawab GET (status ${r.status}) tetapi POST dari browser gagal. Buka tab Network, klik permintaan ai-chat (termasuk baris OPTIONS) dan lihat statusnya.`
    };
  } catch {
    try {
      await fetch(url, { method: 'GET', mode: 'no-cors', signal: AbortSignal.timeout(6000) });
      return {
        code: 'fungsi-belum-aktif',
        hint: 'Server Supabase terjangkau, tetapi fungsi ai-chat tidak menjawab dengan benar: belum dideploy, Verify JWT aktif, atau gagal saat start. Buka alamat fungsi di tab baru dan cek Logs-nya.'
      };
    } catch {
      return {
        code: 'tidak-terjangkau',
        hint: 'Supabase tidak terjangkau: URL project salah, project dijeda (paket Free), atau koneksi internet terputus.'
      };
    }
  }
}

/** Bangun ringkasan database/katalog langsung dari data aktif aplikasi untuk konteks AI. */
export function buildLiveCatalogContext(): string {
  syncLocalGuidesToMock();
  const rupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const dests = AVAILABLE_DESTINATIONS.map(
    (d) => `- ${d.title} (${d.location}) | ${d.category} | ${rupiah(d.unitPrice)}/orang | Rating ${d.rating}`
  ).join('\n');
  const guides = MOCK_GUIDES.map(
    (g) =>
      `- ${g.name} | Status: ${g.isAvailable === false ? 'Offline' : 'Online'} | Lokasi: ${g.location} | Tarif: ${rupiah(g.pricePerDay)}/hari | Rating: ${g.rating > 0 ? g.rating.toFixed(1) : 'Baru'} (${g.completedTours} tur) | Spesialis: ${g.specialties.join(', ')}`
  ).join('\n');
  const umkms = MOCK_UMKM.map(
    (u) => `- ${u.name} (${u.category}, ${u.location}) | Produk: ${u.featuredProduct}${u.discountVoucher ? ` | Voucher: ${u.discountVoucher}` : ''}`
  ).join('\n');
  const transports = TRANSPORT_OPTIONS.map((t) => `- ${t.name}: ${rupiah(t.price)} (${t.capacityText})`).join('\n');

  return [
    'KATALOG AKTIF APLIKASI SAAT INI:',
    `DESTINASI (${AVAILABLE_DESTINATIONS.length}):\n${dests || '- Belum ada destinasi'}`,
    `PEMANDU TERDAFTAR (${MOCK_GUIDES.length}):\n${guides || '- Belum ada pemandu'}`,
    `MITRA UMKM (${MOCK_UMKM.length}):\n${umkms || '- Belum ada UMKM'}`,
    `TRANSPORTASI:\n${transports || '-'}`
  ].join('\n\n');
}

/** Pencarian cerdas langsung ke database/katalog lokal saat Edge Function tidak aktif/offline. */
export function answerFromLiveCatalog(query: string): string {
  syncLocalGuidesToMock();
  const q = query.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter((w) => w.length > 2);
  const rupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

  const matchedDests = AVAILABLE_DESTINATIONS.filter((d) => {
    const hay = `${d.title} ${d.location} ${d.category} ${d.description} ${(d.highlights ?? []).join(' ')}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  });

  const matchedGuides = MOCK_GUIDES.filter((g) => {
    const hay = `${g.name} ${g.location} ${g.specialties.join(' ')} ${g.bio}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  });

  const matchedUmkm = MOCK_UMKM.filter((u) => {
    const hay = `${u.name} ${u.category} ${u.location} ${u.featuredProduct}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  });

  const parts: string[] = [];

  if (matchedDests.length > 0 || /wisata|destinasi|tempat|curug|danau|harga|tiket/.test(q)) {
    const list = (matchedDests.length > 0 ? matchedDests : AVAILABLE_DESTINATIONS).slice(0, 4);
    parts.push(
      `📍 **Destinasi dari Database ZHS (${list.length}):**\n` +
        list.map((d) => `• **${d.title}** (${d.location}) — ${rupiah(d.unitPrice)}/orang`).join('\n')
    );
  }

  if (matchedGuides.length > 0 || /pemandu|guide|booking|pesan|tersedia|online/.test(q)) {
    const list = (matchedGuides.length > 0 ? matchedGuides : MOCK_GUIDES).slice(0, 4);
    parts.push(
      `🧭 **Pemandu Terdaftar di Database (${list.length}):**\n` +
        list
          .map(
            (g) =>
              `• **${g.name}** (${g.isAvailable === false ? 'Offline' : 'Online'}) — ${g.location}, ${rupiah(g.pricePerDay)}/hari`
          )
          .join('\n')
    );
  }

  if (matchedUmkm.length > 0 || /kuliner|makan|umkm|kopi|sate|oleh/.test(q)) {
    const list = (matchedUmkm.length > 0 ? matchedUmkm : MOCK_UMKM).slice(0, 3);
    parts.push(
      `🍽️ **Mitra UMKM Terverifikasi (${list.length}):**\n` +
        list.map((u) => `• **${u.name}** (${u.location}) — ${u.featuredProduct}`).join('\n')
    );
  }

  if (parts.length === 0) {
    parts.push(
      `Berikut ringkasan data yang tersedia di database ZHS saat ini:\n` +
        `• **${AVAILABLE_DESTINATIONS.length} Destinasi Wisata** (mulai ${rupiah(Math.min(...AVAILABLE_DESTINATIONS.map((d) => d.unitPrice)))})\n` +
        `• **${MOCK_GUIDES.filter((g) => g.isAvailable !== false).length} Pemandu Online** dari ${MOCK_GUIDES.length} pemandu terdaftar\n` +
        `• **${MOCK_UMKM.length} Mitra UMKM Lokal**\n\n` +
        `Silakan tanyakan nama destinasi, pemandu, atau kuliner tertentu untuk detail lebih lanjut!`
    );
  }

  return parts.join('\n\n');
}

export async function callGeminiApi(userMessage: string, history: AiHistoryItem[] = []): Promise<string> {
  const { data, error } = await supabase.functions.invoke(AI_FUNCTION, {
    body: {
      message: userMessage,
      history: history.slice(-10).map((m) => ({ role: m.sender === 'user' ? 'user' : 'model', text: m.text })),
      catalogContext: buildLiveCatalogContext()
    }
  });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const status = error.context.status;
      let detail = error.message;
      try {
        const body = await error.context.json();
        detail = body?.error ?? body?.message ?? JSON.stringify(body);
      } catch {
        detail = await error.context.text().catch(() => detail);
      }
      const hint = HINTS[status];
      console.error(`[ZHS] ai-chat gagal [${status}]: ${detail}${hint ? `\n→ ${hint}` : ''}`);
      throw new AiError(status, detail);
    }
    const diag = await diagnoseFetchFailure();
    console.error(`[ZHS] ai-chat gagal [${diag.code}]: ${error.message}\n→ ${diag.hint}`);
    throw new AiError(undefined, error.message, diag.code);
  }

  return data?.reply ?? 'Maaf, asisten ZHS sedang tidak dapat menjawab. Silakan coba lagi.';
}
