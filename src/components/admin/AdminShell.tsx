import React, { useEffect, useState } from 'react';
import {
  CalendarCheck, LayoutDashboard, LogOut, Menu, X, MapPin, UserCircle, MessageSquare, Settings, ShieldCheck, Ticket, UserCheck, Users, Wallet
} from 'lucide-react';
import { fetchDashboard } from '../../services/adminService';
import { subscribeDemoBridge } from '../../services/localDemoBridge';
import { AdminGuideReviewScreen } from '../screens/AdminGuideReviewScreen';
import { AdminSupportInbox } from '../screens/AdminSupportInbox';
import { DashboardTab } from './DashboardTab';
import { BookingsTab, GuidesTab, UsersTab, WithdrawalsTab } from './OperationsTabs';
import { DestinationsTab, VouchersTab } from './CatalogTabs';
import { SettingsTab } from './SettingsTab';
import { AccountTab } from './AccountTab';
import { useLoad } from './ui';

export type AdminTab =
  | 'ringkasan' | 'pemesanan' | 'verifikasi' | 'pemandu' | 'pengguna' | 'penarikan'
  | 'destinasi' | 'voucher' | 'pengaturan' | 'bantuan' | 'akun';

const NAV: { id: AdminTab; label: string; icon: React.ReactNode; group: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" />, group: 'Operasional' },
  { id: 'pemesanan', label: 'Pemesanan', icon: <CalendarCheck className="w-4 h-4" />, group: 'Operasional' },
  { id: 'penarikan', label: 'Penarikan Dana', icon: <Wallet className="w-4 h-4" />, group: 'Operasional' },
  { id: 'bantuan', label: 'Pusat Bantuan', icon: <MessageSquare className="w-4 h-4" />, group: 'Operasional' },
  { id: 'verifikasi', label: 'Verifikasi Pemandu', icon: <ShieldCheck className="w-4 h-4" />, group: 'Pengguna' },
  { id: 'pemandu', label: 'Data Pemandu', icon: <UserCheck className="w-4 h-4" />, group: 'Pengguna' },
  { id: 'pengguna', label: 'Pengguna', icon: <Users className="w-4 h-4" />, group: 'Pengguna' },
  { id: 'destinasi', label: 'Destinasi', icon: <MapPin className="w-4 h-4" />, group: 'Katalog' },
  { id: 'voucher', label: 'Voucher', icon: <Ticket className="w-4 h-4" />, group: 'Katalog' },
  { id: 'pengaturan', label: 'Pengaturan', icon: <Settings className="w-4 h-4" />, group: 'Katalog' },
  { id: 'akun', label: 'Akun Saya', icon: <UserCircle className="w-4 h-4" />, group: 'Akun' }
];

/** Kerangka panel admin: menu samping (desktop) / menu geser (ponsel) + penanda jumlah yang perlu tindakan. */
export const AdminShell: React.FC<{ adminId: string; adminName: string; onLogout: () => void }> = ({ adminId, adminName: initialName, onLogout }) => {
  const [adminName, setAdminName] = useState(initialName);
  const [tab, setTabState] = useState<AdminTab>('ringkasan');
  const [menuOpen, setMenuOpen] = useState(false);
  const setTab = (t: AdminTab) => { setTabState(t); setMenuOpen(false); window.scrollTo({ top: 0 }); };
  const stats = useLoad(fetchDashboard, []);

  // segarkan penanda berkala + real-time BroadcastChannel/storage
  useEffect(() => {
    const unsub = subscribeDemoBridge(() => void stats.reload());
    const t = setInterval(() => void stats.reload(), 5000);
    return () => { unsub(); clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [menuOpen]);

  const badge = (id: AdminTab): number => {
    const s = stats.data;
    if (!s) return 0;
    return id === 'verifikasi' ? s.guides_pending : id === 'bantuan' ? s.open_tickets : id === 'penarikan' ? s.pending_withdrawals : 0;
  };

  const go = (id: string) => setTab(id as AdminTab);
  const current = NAV.find((n) => n.id === tab);
  const navButton = (item: (typeof NAV)[number], compact: boolean) => {
    const n = badge(item.id);
    return (
      <button
        key={item.id}
        onClick={() => setTab(item.id)}
        className={`flex items-center gap-2.5 rounded-xl font-bold transition-colors whitespace-nowrap ${
          compact ? 'px-3.5 py-3 text-sm' : 'w-full px-3.5 py-2.5 text-xs'
        } ${tab === item.id ? 'bg-[#19324d] text-white shadow-sm' : 'text-slate-800 hover:bg-slate-100'}`}
      >
        {item.icon}
        <span className="flex-1 text-left">{item.label}</span>
        {n > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-extrabold flex items-center justify-center">{n > 99 ? '99+' : n}</span>}
      </button>
    );
  };
  const groups = Array.from(new Set(NAV.map((n) => n.group)));
  const pendingTotal = NAV.reduce((a, n) => a + badge(n.id), 0);
  const sidebar = (large: boolean) => (
    <>
      <div className="px-2 pt-1 pr-10 lg:pr-2">
        <p className="text-lg font-black text-[#0f2034]">ZHS Admin</p>
        <p className="text-xs text-slate-700 truncate">{adminName}</p>
      </div>
      <nav className="flex-1 space-y-4">
        {groups.map((g) => (
          <div key={g} className="space-y-1">
            <p className="px-3.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">{g}</p>
            {NAV.filter((n) => n.group === g).map((n) => navButton(n, large))}
          </div>
        ))}
      </nav>
      <button onClick={onLogout} className={`flex items-center gap-2.5 px-3.5 rounded-xl font-bold text-slate-700 hover:bg-slate-100 border border-slate-300 ${large ? 'py-3 text-sm' : 'py-2.5 text-xs'}`}>
        <LogOut className="w-4 h-4" /> Keluar
      </button>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 lg:flex">
      {/* menu samping (desktop) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 h-screen sticky top-0 p-4 gap-4 overflow-y-auto">
        {sidebar(false)}
      </aside>

      {/* bilah atas (ponsel/tablet) */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#19324d] text-white shadow-md">
        <div className="flex items-center gap-3 px-3 py-2.5">
          <button onClick={() => setMenuOpen(true)} aria-label="Buka menu" className="relative p-2 rounded-xl hover:bg-white/10">
            <Menu className="w-6 h-6" />
            {pendingTotal > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#19324d]" />}
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200 leading-none">ZHS Admin</p>
            <p className="text-base font-extrabold truncate leading-tight mt-0.5">{current?.label}</p>
          </div>
          <button onClick={onLogout} aria-label="Keluar" className="p-2 rounded-xl hover:bg-white/10"><LogOut className="w-5 h-5" /></button>
        </div>
      </div>

      {/* drawer menu (ponsel/tablet) */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[82%] max-w-xs bg-white p-4 flex flex-col gap-4 overflow-y-auto shadow-2xl">
            <button onClick={() => setMenuOpen(false)} aria-label="Tutup menu" className="absolute top-3 right-3 p-2 rounded-xl hover:bg-slate-100 text-slate-700"><X className="w-5 h-5" /></button>
            {sidebar(true)}
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto p-4 sm:p-6 pb-16">
          {tab === 'ringkasan' && <DashboardTab stats={stats.data} loading={stats.loading} error={stats.error} reload={() => void stats.reload()} goto={go} />}
          {tab === 'pemesanan' && <BookingsTab />}
          {tab === 'penarikan' && <WithdrawalsTab onChanged={() => void stats.reload()} />}
          {tab === 'bantuan' && <AdminSupportInbox adminId={adminId} />}
          {tab === 'verifikasi' && <AdminGuideReviewScreen onChanged={() => void stats.reload()} />}
          {tab === 'pemandu' && <GuidesTab />}
          {tab === 'pengguna' && <UsersTab selfId={adminId} />}
          {tab === 'destinasi' && <DestinationsTab />}
          {tab === 'voucher' && <VouchersTab />}
          {tab === 'pengaturan' && <SettingsTab />}
          {tab === 'akun' && <AccountTab adminId={adminId} adminName={adminName} onNameChanged={setAdminName} />}
        </div>
      </main>
    </div>
  );
};
