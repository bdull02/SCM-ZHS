import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Btn, Card, ErrorBox, Field, PageTitle, inputCls } from './ui';

const MIN_PASSWORD = 10;

const passwordProblem = (oldPw: string, next: string, confirm: string): string => {
  if (!oldPw) return 'Password saat ini wajib diisi.';
  if (next.length < MIN_PASSWORD) return `Password baru minimal ${MIN_PASSWORD} karakter.`;
  if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) return 'Password baru harus mengandung huruf dan angka.';
  if (next === oldPw) return 'Password baru harus berbeda dari password saat ini.';
  if (next !== confirm) return 'Konfirmasi password baru tidak sama.';
  return '';
};

const PasswordInput: React.FC<{ value: string; onChange: (v: string) => void; autoComplete: string; show: boolean }> = ({ value, onChange, autoComplete, show }) => (
  <input type={show ? 'text' : 'password'} value={value} autoComplete={autoComplete} className={inputCls} onChange={(e) => onChange(e.target.value)} />
);

/** Akun admin yang sedang login: ubah nama tampilan dan ganti password. Email diubah lewat dashboard Supabase. */
export const AccountTab: React.FC<{ adminId: string; adminName: string; onNameChanged: (name: string) => void }> = ({ adminId, adminName, onNameChanged }) => {
  const [email, setEmail] = useState('');
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''));
  }, []);

  // ----- nama -----
  const [name, setName] = useState(adminName);
  const [nameBusy, setNameBusy] = useState(false);
  const [nameErr, setNameErr] = useState('');
  const [nameOk, setNameOk] = useState('');
  const saveName = async () => {
    const clean = name.trim();
    setNameErr(''); setNameOk('');
    if (clean.length < 2 || clean.length > 80) { setNameErr('Nama harus 2-80 karakter.'); return; }
    setNameBusy(true);
    try {
      const { error } = await supabase.from('profiles').update({ full_name: clean }).eq('id', adminId);
      if (error) throw error;
      onNameChanged(clean);
      setNameOk('Nama diperbarui.');
    } catch (e: any) { setNameErr(e?.message ?? 'Gagal menyimpan nama'); }
    finally { setNameBusy(false); }
  };

  // ----- password -----
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [show, setShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwErr, setPwErr] = useState('');
  const [pwOk, setPwOk] = useState('');
  const savePassword = async () => {
    setPwErr(''); setPwOk('');
    const problem = passwordProblem(oldPw, newPw, confirmPw);
    if (problem) { setPwErr(problem); return; }
    if (!email) { setPwErr('Email akun tidak terbaca. Muat ulang halaman.'); return; }
    setPwBusy(true);
    try {
      // Verifikasi password lama dengan login ulang, agar sesi yang tertinggal terbuka tidak cukup untuk mengunci akun.
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password: oldPw });
      if (authError) { setPwErr('Password saat ini salah.'); return; }
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) { setPwErr(error.message || 'Gagal mengganti password'); return; }
      setOldPw(''); setNewPw(''); setConfirmPw('');
      setPwOk('Password berhasil diganti. Gunakan password baru saat login berikutnya.');
    } catch (e: any) { setPwErr(e?.message ?? 'Gagal mengganti password'); }
    finally { setPwBusy(false); }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <PageTitle title="Akun Saya" subtitle="Nama tampilan dan keamanan akun admin" />

      <Card title="Profil">
        <div className="space-y-4">
          <Field label="Email" hint="Email tidak dapat diubah dari panel. Ubah lewat dashboard Supabase jika perlu.">
            <input value={email} disabled className={inputCls} />
          </Field>
          <Field label="Nama tampilan">
            <input value={name} maxLength={80} className={inputCls} onChange={(e) => { setName(e.target.value); setNameOk(''); }} />
          </Field>
          <ErrorBox message={nameErr} />
          {nameOk && <div className="bg-emerald-50 border border-emerald-400 text-emerald-800 text-xs rounded-2xl p-3">{nameOk}</div>}
          <div className="flex justify-end">
            <Btn disabled={nameBusy || name.trim() === adminName} onClick={() => void saveName()}>{nameBusy ? 'Menyimpan…' : 'Simpan Nama'}</Btn>
          </div>
        </div>
      </Card>

      <Card
        title="Ganti password"
        right={
          <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} {show ? 'Sembunyikan' : 'Tampilkan'}
          </button>
        }
      >
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void savePassword(); }}>
          <Field label="Password saat ini"><PasswordInput value={oldPw} onChange={setOldPw} autoComplete="current-password" show={show} /></Field>
          <Field label="Password baru" hint={`Minimal ${MIN_PASSWORD} karakter, kombinasi huruf dan angka.`}>
            <PasswordInput value={newPw} onChange={setNewPw} autoComplete="new-password" show={show} />
          </Field>
          <Field label="Ulangi password baru"><PasswordInput value={confirmPw} onChange={setConfirmPw} autoComplete="new-password" show={show} /></Field>
          <ErrorBox message={pwErr} />
          {pwOk && <div className="bg-emerald-50 border border-emerald-400 text-emerald-800 text-xs rounded-2xl p-3">{pwOk}</div>}
          <div className="flex justify-end">
            <Btn type="submit" disabled={pwBusy || !oldPw || !newPw || !confirmPw}>{pwBusy ? 'Memproses…' : 'Ganti Password'}</Btn>
          </div>
        </form>
      </Card>
    </div>
  );
};
