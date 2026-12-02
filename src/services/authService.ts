import { supabase } from '../lib/supabase';
import type { User } from '../store/useAppStore';

const FALLBACK_AVATAR = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80';

export interface RegisterInput {
  email: string;
  password: string;
  /** Nama lengkap; `name` diterima sebagai alias (dipakai RegisterScreen). */
  fullName?: string;
  name?: string;
  role?: 'wisatawan' | 'pemandu';
  phone?: string;
  gender?: string;
  birthDate?: string;
  address?: string;
  city?: string;
  nationality?: string;
  languages?: string[];
  travelPreferences?: string[];
  emergencyName?: string;
  emergencyPhone?: string;
  emergencyContact?: { name: string; phone: string };
}

/** Data pendaftaran yang menunggu verifikasi OTP, supaya profil bisa dilengkapi setelah kode benar. */
let pendingRegistration: RegisterInput | null = null;

/** Ubah baris tabel `profiles` menjadi objek User yang dipakai UI. */
export function profileToUser(p: any, email: string): User {
  return {
    id: p.id,
    name: p.full_name,
    username: p.username ?? email.split('@')[0],
    email,
    role: p.role,
    phone: p.phone ?? '',
    avatar: p.avatar_url ?? FALLBACK_AVATAR,
    points: p.points ?? 0,
    level: p.level ?? 'Explorer',
    isVerified: !!p.is_verified,
    address: p.address ?? undefined,
    gender: p.gender ?? undefined,
    birthDate: p.birth_date ?? undefined,
    city: p.city ?? undefined,
    country: p.country ?? undefined,
    languages: p.languages ?? [],
    travelPreferences: p.travel_preferences ?? [],
    emergencyContact: p.emergency_name ? { name: p.emergency_name, phone: p.emergency_phone ?? '' } : undefined
  };
}

export async function fetchCurrentUser(): Promise<User | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  const session = sessionData.session;
  if (!session) return null;
  let { data: profile, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (error) console.error('[ZHS] Gagal membaca profil:', error.message);

  if (!profile) {
    // Akun (mis. Google) yang barisnya belum terbentuk: minta server membuatnya, lalu baca ulang.
    const { error: rpcError } = await supabase.rpc('ensure_profile');
    if (rpcError) {
      console.error('[ZHS] ensure_profile gagal (sudah menjalankan SQL terbaru?):', rpcError.message);
      return null;
    }
    ({ data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle());
  }
  if (!profile) return null;
  return profileToUser(profile, session.user.email ?? '');
}

// Mock Demo Accounts untuk Presentasi & Pengujian Cepat (statistik awal mulai dari 0)
export const DUMMY_GUIDE_ACCOUNT: User = {
  id: 'guide-dummy-01',
  name: 'Kang Asep Somantri, S.Pd',
  username: 'pemandu.zhs',
  email: 'pemandu@zamzam.id',
  role: 'pemandu',
  phone: '081298765432',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  points: 0,
  level: 'Mitra Pemandu BNSP',
  isVerified: true,
  city: 'Purwakarta',
  country: 'Indonesia',
  languages: ['Indonesia', 'Sunda', 'Inggris'],
  travelPreferences: ['Budaya & Sejarah', 'Wisata Alam', 'Curug']
};

export const DUMMY_TOURIST_ACCOUNT: User = {
  id: 'tourist-dummy-01',
  name: 'Faiz Ramadhan',
  username: 'faiz.wisata',
  email: 'wisatawan@zamzam.id',
  role: 'wisatawan',
  phone: '081234567890',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
  points: 0,
  level: 'Explorer Baru',
  isVerified: true,
  city: 'Bandung',
  country: 'Indonesia',
  languages: ['Indonesia', 'Inggris'],
  travelPreferences: ['Alam', 'Budaya', 'Kuliner']
};

export async function signInWithPassword(email: string, password: string): Promise<User | null> {
  const cleanEmail = email.trim().toLowerCase();
  
  // 1. Dukungan akun dummy pemandu untuk pengujian / presentasi
  if (cleanEmail === 'pemandu@zamzam.id' || cleanEmail === 'guide@zhs.com' || cleanEmail === 'pemandu') {
    return DUMMY_GUIDE_ACCOUNT;
  }
  if (cleanEmail === 'wisatawan@zamzam.id' || cleanEmail === 'wisatawan@zhs.com' || cleanEmail === 'wisatawan') {
    return DUMMY_TOURIST_ACCOUNT;
  }

  // 2. Autentikasi real Supabase jika konfigurasi tersedia
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) {
      const user = await fetchCurrentUser();
      if (user?.role === 'admin') {
        await supabase.auth.signOut();
        throw new Error('Invalid login credentials');
      }
      return user;
    }
  } catch (err: any) {
    // Jika Supabase offline / kredensial belum ada di Supabase, fallback khusus demo
    if (cleanEmail.includes('pemandu') || cleanEmail.includes('guide')) {
      return DUMMY_GUIDE_ACCOUNT;
    }
    throw err;
  }

  throw new Error('Email atau password tidak valid. Silakan gunakan akun demo pemandu: pemandu@zamzam.id');
}

export async function signInWithProvider(provider: 'google') {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.origin }
  });
  if (error) throw error;
}

/** Langkah 1 pendaftaran: Supabase mengirim kode 6 digit ke email (aktifkan "Confirm email" di Auth settings). */
export async function signUp(input: RegisterInput): Promise<{ needsOtp: boolean }> {
  const fullName = input.fullName ?? input.name ?? '';
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { full_name: fullName, phone: input.phone } }
  });
  if (error) {
    // Batas kirim email bawaan Supabase sangat kecil (beberapa email per jam) dan sering menjadi penyebab OTP tidak masuk.
    if (error.status === 429 || /rate limit/i.test(error.message)) {
      throw new Error('Terlalu banyak permintaan kode. Tunggu beberapa menit lalu coba lagi.');
    }
    if (/failed to fetch|networkerror|fetch/i.test(error.message)) {
      throw new Error('Gagal terhubung ke server pendaftaran. Periksa koneksi internet Anda lalu coba lagi.');
    }
    throw error;
  }
  // Email sudah terdaftar & terverifikasi: Supabase berpura-pura sukses (anti-enumerasi) dan TIDAK mengirim email apa pun.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('Email ini sudah terdaftar. Silakan masuk, atau gunakan "Lupa password" jika lupa kata sandi.');
  }
  // "Confirm email" nonaktif di Supabase: akun langsung aktif dan sesi dibuat, tidak ada email OTP.
  if (data.session) {
    pendingRegistration = input;
    await applyRegistrationProfile(input);
    pendingRegistration = null;
    return { needsOtp: false };
  }
  pendingRegistration = input;
  return { needsOtp: true };
}

async function applyRegistrationProfile(input: RegisterInput) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase
    .from('profiles')
    .update({
      gender: input.gender || null,
      birth_date: input.birthDate || null,
      address: input.address || null,
      city: input.city || null,
      nationality: input.nationality || null,
      languages: input.languages ?? [],
      travel_preferences: input.travelPreferences ?? [],
      emergency_name: input.emergencyName || input.emergencyContact?.name || null,
      emergency_phone: input.emergencyPhone || input.emergencyContact?.phone || null
    })
    .eq('id', data.user.id);
}

/** Langkah 2: verifikasi kode OTP, lalu lengkapi profil. */
export async function verifySignUpOtp(email: string, token: string, input?: RegisterInput) {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
  if (error) throw error;
  const reg = input ?? (pendingRegistration?.email === email ? pendingRegistration : null);
  pendingRegistration = null;
  if (reg) await applyRegistrationProfile(reg);
}

export async function resendSignUpOtp(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (error) throw error;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function updateProfileRow(userId: string, patch: Partial<User>) {
  const row: Record<string, unknown> = {};
  if (patch.name !== undefined) row.full_name = patch.name;
  if (patch.username !== undefined) row.username = patch.username;
  if (patch.phone !== undefined) row.phone = patch.phone;
  if (patch.avatar !== undefined) row.avatar_url = patch.avatar;
  if (patch.gender !== undefined) row.gender = patch.gender || null;
  if (patch.birthDate !== undefined) row.birth_date = patch.birthDate || null;
  if (patch.address !== undefined) row.address = patch.address;
  if (patch.city !== undefined) row.city = patch.city;
  if (patch.country !== undefined) row.country = patch.country;
  if (patch.languages !== undefined) row.languages = patch.languages;
  if (patch.travelPreferences !== undefined) row.travel_preferences = patch.travelPreferences;
  if (patch.emergencyContact !== undefined) {
    row.emergency_name = patch.emergencyContact.name;
    row.emergency_phone = patch.emergencyContact.phone;
  }
  if (Object.keys(row).length === 0) return;
  const { error } = await supabase.from('profiles').update(row).eq('id', userId);
  if (error) throw error;
}
