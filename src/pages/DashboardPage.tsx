import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

// ─── shared helpers ────────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xl font-bold text-white mb-4 pb-2 border-b border-zinc-700">
      {children}
    </h2>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function Msg({ text }: { text: string }) {
  if (!text) return null;
  const ok = text.toLowerCase().includes('success') || text.toLowerCase().includes('created') ||
             text.toLowerCase().includes('assigned') || text.toLowerCase().includes('updated') ||
             text.toLowerCase().includes('added') || text.toLowerCase().includes('placed') ||
             text.toLowerCase().includes('hired') || text.toLowerCase().includes('removed') ||
             text.toLowerCase().includes('finished') || text.toLowerCase().includes('marked');
  return (
    <div className={`mb-4 p-3 border rounded text-sm font-medium text-center ${
      ok ? 'bg-green-900/40 border-green-700 text-green-400' : 'bg-red-900/40 border-red-700 text-red-400'
    }`}>
      {text}
    </div>
  );
}

const inputCls = 'w-full border border-zinc-700 p-2.5 rounded-lg bg-zinc-800 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-700 text-sm';
const btnPrimary = 'w-full px-4 py-2.5 bg-red-800 hover:bg-red-700 text-white font-bold rounded-lg transition text-sm';
const btnSecondary = 'px-3 py-1.5 text-sm font-medium rounded-lg transition';

// ─── HQ ANALYTICS TYPES & CHART COMPONENTS ────────────────────────────────────

type HQAnalytics = {
  totalRevenue:     number;
  totalOrders:      number;
  avgTicket:        number;
  retentionRate:    number;
  newRate:          number;
  trend:            Array<Record<string, string | number>>;
  branchNames:      string[];
  branchPerformance: Array<{
    branchId: number; name: string; location: string; imageUrl: string | null;
    totalOrders: number; totalRevenue: number; staffCount: number;
    efficiency: number; revenueShare: number; avgOrder: number;
  }>;
};

const BRANCH_COLORS = ['#d97706', '#dc2626', '#3b82f6', '#10b981', '#8b5cf6', '#f97316'];

function DonutChart({ rate, label, size = 128 }: { rate: number; label: string; size?: number }) {
  const r = size * 0.38;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const filled = ((rate || 0) / 100) * circumference;
  const sw = size * 0.09;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#27272a" strokeWidth={sw} />
      {rate > 0 && (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#d97706" strokeWidth={sw}
          strokeDasharray={`${filled} ${circumference - filled}`}
          strokeDashoffset={circumference * 0.25}
          strokeLinecap="round"
        />
      )}
      <text x={cx} y={cy - 4} textAnchor="middle" fill="white"
        fontSize={size * 0.15} fontWeight="bold" fontFamily="sans-serif">
        {rate}%
      </text>
      <text x={cx} y={cy + size * 0.12} textAnchor="middle" fill="#71717a"
        fontSize={size * 0.075} fontFamily="sans-serif">
        {label}
      </text>
    </svg>
  );
}

function TrendChart({ trend, branchNames }: { trend: Array<Record<string, string | number>>; branchNames: string[] }) {
  const maxVal = Math.max(
    ...trend.flatMap(d => branchNames.map(b => (d[b] as number) || 0)),
    1
  );
  return (
    <div className="flex items-end justify-between gap-1 h-36 mt-2">
      {trend.map((day, di) => (
        <div key={di} className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <div className="flex items-end gap-0.5 w-full h-28">
            {branchNames.map((name, i) => {
              const value  = (day[name] as number) || 0;
              const h      = Math.max((value / maxVal) * 100, value > 0 ? 5 : 0);
              return (
                <div key={name}
                  title={`${name}: £${value.toFixed(2)}`}
                  className="flex-1 rounded-t-sm transition-all cursor-help"
                  style={{ height: `${h}%`, backgroundColor: BRANCH_COLORS[i % BRANCH_COLORS.length], opacity: value > 0 ? 1 : 0.15 }}
                />
              );
            })}
          </div>
          <span className="text-[9px] text-zinc-500 truncate w-full text-center">{day['day'] as string}</span>
        </div>
      ))}
    </div>
  );
}

// ─── ADMIN DASHBOARD ───────────────────────────────────────────────────────────
function AdminDashboard() {
  const [branches, setBranches] = useState<Array<{ id: number; name: string; location: string; streetNumber: string; isActive: boolean; manager: { name: string } | null; _count: { staff: number; menuItems: number; orders: number } }>>([]);
  const [users, setUsers]       = useState<Array<{ id: number; name: string; email: string; phone: string; role: string; isActive: boolean }>>([]);
  const [hqManagers, setHqManagers] = useState<Array<{ id: number; name: string; email: string; phone: string; isActive: boolean }>>([]);

  // Branch form
  const [bName, setBName]       = useState('');
  const [bLoc, setBLoc]         = useState('');
  const [bStreet, setBStreet]   = useState('');
  const [bImageUrl, setBImage]  = useState('');
  const [bMsg, setBMsg]         = useState('');
  const [branchImgs, setBranchImgs] = useState<Array<{ filename: string; url: string }>>([]);

  // HQ Executive form
  const [hqName, setHqName]   = useState('');
  const [hqEmail, setHqEmail] = useState('');
  const [hqPhone, setHqPhone] = useState('');
  const [hqPass, setHqPass]   = useState('');
  const [hqConf, setHqConf]   = useState('');
  const [hqMsg, setHqMsg]     = useState('');

  // Admin form
  const [aName, setAName]   = useState('');
  const [aEmail, setAEmail] = useState('');
  const [aPhone, setAPhone] = useState('');
  const [aPass, setAPass]   = useState('');
  const [aMsg, setAMsg]     = useState('');

  // Role change
  const [roleMsg, setRoleMsg] = useState('');

  async function load() {
    const [br, us, hq, imgs] = await Promise.all([
      api.get('/api/admin/branches'),
      api.get('/api/admin/users'),
      api.get('/api/admin/hq-managers'),
      api.get('/api/admin/branch-images'),
    ]);
    setBranches(br.data as typeof branches);
    setUsers(us.data as typeof users);
    setHqManagers(hq.data as typeof hqManagers);
    setBranchImgs(imgs.data as typeof branchImgs);
  }

  useEffect(() => { void load(); }, []);

  async function createBranch(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/admin/branches', {
        name: bName, location: bLoc, streetNumber: bStreet,
        imageUrl: bImageUrl || null,
      });
      setBMsg('Branch created successfully!');
      setBName(''); setBLoc(''); setBStreet(''); setBImage('');
      void load();
    } catch { setBMsg('Error creating branch.'); }
  }

  async function createHQ(e: React.FormEvent) {
    e.preventDefault();
    if (hqPass !== hqConf) { setHqMsg('Passwords do not match.'); return; }
    try {
      await api.post('/api/admin/hq-managers', {
        name: hqName, email: hqEmail, phone: `+44${hqPhone}`,
        password: hqPass, confirmPassword: hqConf,
      });
      setHqMsg('HQ Executive created successfully!');
      setHqName(''); setHqEmail(''); setHqPhone(''); setHqPass(''); setHqConf('');
      void load();
    } catch { setHqMsg('Email already in use.'); }
  }

  async function createAdmin(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/admin/users', { name: aName, email: aEmail, phone: `+44${aPhone}`, password: aPass });
      setAMsg('Admin created successfully!');
      setAName(''); setAEmail(''); setAPhone(''); setAPass('');
      void load();
    } catch { setAMsg('Email already in use.'); }
  }

  async function toggleUser(id: number, isActive: boolean) {
    await api.patch(`/api/admin/users/${id}/${isActive ? 'terminate' : 'activate'}`);
    void load();
  }

  async function changeRole(id: number, role: string) {
    setRoleMsg('');
    try {
      await api.patch(`/api/admin/users/${id}/role`, { role });
      setRoleMsg(`Role updated to ${role}.`);
      void load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setRoleMsg(e.response?.data?.error || 'Failed to update role.');
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create Branch */}
        <Card>
          <SectionTitle>Create Branch</SectionTitle>
          <Msg text={bMsg} />
          <form onSubmit={createBranch} className="space-y-3">
            <input className={inputCls} placeholder="Branch name (e.g. Steakz Mayfair)" value={bName} onChange={(e) => setBName(e.target.value)} required />
            <input className={inputCls} placeholder="UK Location (e.g. London)" value={bLoc} onChange={(e) => setBLoc(e.target.value)} required />
            <input className={inputCls} placeholder="Street number (e.g. 42 Oxford Street)" value={bStreet} onChange={(e) => setBStreet(e.target.value)} required />

            {/* Branch image picker */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Branch Image (optional)</label>
              <select
                className={inputCls}
                value={bImageUrl}
                onChange={(e) => setBImage(e.target.value)}
              >
                <option value="">— No image —</option>
                {branchImgs.map((img) => (
                  <option key={img.filename} value={img.url}>{img.filename}</option>
                ))}
              </select>
            </div>

            {/* Preview */}
            {bImageUrl && (
              <div className="rounded-lg overflow-hidden border border-zinc-700 h-36">
                <img
                  src={`http://localhost:3000${bImageUrl}`}
                  alt="Branch preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <button type="submit" className={btnPrimary}>Create Branch</button>
          </form>
        </Card>

        {/* Create HQ Executive */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <SectionTitle>Create HQ Executive</SectionTitle>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-xs font-bold rounded-full -mt-4">Senior</span>
          </div>
          <Msg text={hqMsg} />
          <form onSubmit={createHQ} className="space-y-3">
            <input className={inputCls} placeholder="Full name" value={hqName} onChange={(e) => setHqName(e.target.value)} required />
            <input className={inputCls} type="email" placeholder="Email" value={hqEmail} onChange={(e) => setHqEmail(e.target.value)} required />
            <div className="flex">
              <span className="inline-flex items-center px-3 border border-r-0 border-zinc-700 bg-zinc-800 text-zinc-400 text-sm rounded-l-lg select-none">+44</span>
              <input className="flex-1 border border-zinc-700 bg-zinc-800 text-white placeholder:text-zinc-500 p-2.5 rounded-r-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-700" placeholder="9 digits" maxLength={9} value={hqPhone} onChange={(e) => setHqPhone(e.target.value.replace(/\D/g, '').slice(0, 9))} required />
            </div>
            <input className={inputCls} type="password" placeholder="Password" value={hqPass} onChange={(e) => setHqPass(e.target.value)} required />
            <input
              className={`${inputCls} ${hqConf && hqConf !== hqPass ? 'border-red-400' : ''}`}
              type="password" placeholder="Confirm password"
              value={hqConf} onChange={(e) => setHqConf(e.target.value)} required
            />
            {hqConf && hqConf !== hqPass && (
              <p className="text-xs text-red-500 -mt-2">Passwords do not match.</p>
            )}
            <button type="submit" className="w-full px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition text-sm">
              Create HQ Executive
            </button>
          </form>
        </Card>
      </div>

      {/* HQ Executives list */}
      {hqManagers.length > 0 && (
        <Card>
          <SectionTitle>HQ Executives ({hqManagers.length})</SectionTitle>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-amber-900/20 border-b border-amber-800">
                <tr>{['Name','Email','Phone','Status','Action'].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold text-amber-400">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {hqManagers.map((m, i) => (
                  <tr key={m.id} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-amber-900/10'}>
                    <td className="px-4 py-3 font-medium text-white">{m.name}</td>
                    <td className="px-4 py-3 text-zinc-400">{m.email}</td>
                    <td className="px-4 py-3 text-zinc-400">{m.phone}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${m.isActive ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                        {m.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => void toggleUser(m.id, m.isActive)} className={`${btnSecondary} ${m.isActive ? 'bg-red-900/50 hover:bg-red-900 text-red-400' : 'bg-green-900/50 hover:bg-green-900 text-green-400'}`}>
                        {m.isActive ? 'Terminate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create Admin */}
        <Card>
          <SectionTitle>Create Admin Account</SectionTitle>
          <Msg text={aMsg} />
          <form onSubmit={createAdmin} className="space-y-3">
            <input className={inputCls} placeholder="Full name" value={aName} onChange={(e) => setAName(e.target.value)} required />
            <input className={inputCls} type="email" placeholder="Email" value={aEmail} onChange={(e) => setAEmail(e.target.value)} required />
            <div className="flex">
              <span className="inline-flex items-center px-3 border border-r-0 border-zinc-700 bg-zinc-800 text-zinc-400 text-sm rounded-l-lg">+44</span>
              <input className="flex-1 border border-zinc-700 bg-zinc-800 text-white placeholder:text-zinc-500 p-2.5 rounded-r-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-700" placeholder="9 digits" maxLength={9} value={aPhone} onChange={(e) => setAPhone(e.target.value.replace(/\D/g, '').slice(0, 9))} required />
            </div>
            <input className={inputCls} type="password" placeholder="Password" value={aPass} onChange={(e) => setAPass(e.target.value)} required />
            <button type="submit" className={btnPrimary}>Create Admin</button>
          </form>
        </Card>
        <div />{/* spacer */}
      </div>

      {/* Branches list */}
      <Card>
        <SectionTitle>All Branches ({branches.length})</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-800/60 border-b border-zinc-700">
              <tr>{['Name','Location','Street','Manager','Staff','Orders','Status'].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-zinc-400">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {branches.map((b, i) => (
                <tr key={b.id} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/40'}>
                  <td className="px-4 py-3 font-medium text-white">{b.name}</td>
                  <td className="px-4 py-3 text-zinc-400">{b.location}</td>
                  <td className="px-4 py-3 text-zinc-400">{b.streetNumber}</td>
                  <td className="px-4 py-3 text-zinc-400">{b.manager?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-zinc-400">{b._count.staff}</td>
                  <td className="px-4 py-3 text-zinc-400">{b._count.orders}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${b.isActive ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                      {b.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Users list */}
      <Card>
        <SectionTitle>All Users ({users.length})</SectionTitle>
        {roleMsg && <Msg text={roleMsg} />}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-800/60 border-b border-zinc-700">
              <tr>{['Name','Email','Phone','Role','Status','Change Role','Action'].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-zinc-400">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.id} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/40'}>
                  <td className="px-4 py-3 font-medium text-white">{u.name}</td>
                  <td className="px-4 py-3 text-zinc-400">{u.email}</td>
                  <td className="px-4 py-3 text-zinc-400">{u.phone}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-zinc-700 text-zinc-300 rounded-full text-xs font-medium">{u.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== 'ADMIN' ? (
                      <select
                        defaultValue={u.role}
                        onChange={(e) => void changeRole(u.id, e.target.value)}
                        className="border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-red-700"
                      >
                        <option value="HEADQUARTER_MANAGER">HQ Manager</option>
                        <option value="BRANCH_MANAGER">Branch Manager</option>
                        <option value="CHEF">Chef</option>
                        <option value="CHIEF_SUPERVISOR">Chief Supervisor</option>
                        <option value="CASHIER">Cashier / Waiter</option>
                        <option value="CUSTOMER">Customer</option>
                      </select>
                    ) : (
                      <span className="text-xs text-zinc-600 italic">Admin — no change</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => void toggleUser(u.id, u.isActive)} className={`${btnSecondary} ${u.isActive ? 'bg-red-900/50 hover:bg-red-900 text-red-400' : 'bg-green-900/50 hover:bg-green-900 text-green-400'}`}>
                      {u.isActive ? 'Terminate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── HQ MANAGER DASHBOARD ──────────────────────────────────────────────────────
type HQTab = 'overview' | 'managers' | 'reports';

function HQDashboard() {
  const [tab, setTab]           = useState<HQTab>('overview');
  const [analytics, setAnalytics] = useState<HQAnalytics | null>(null);
  const [data, setData]         = useState<Array<{ branchId: number; branchName: string; location: string; streetNumber: string; manager: { name: string } | null; seniorStaff: Array<{ id: number; name: string; role: string }>; totalOrders: number; totalSales: number }>>([]);
  const [managers, setManagers] = useState<Array<{ id: number; name: string; email: string; branchId: number | null; branch: { name: string } | null }>>([]);
  const [branches, setBranches] = useState<Array<{ id: number; name: string }>>([]);
  const [report, setReport]     = useState<Array<{ branch: string; totalSales: number; totalOrders: number }>>([]);

  // Manager forms
  const [mName, setMName]     = useState('');
  const [mEmail, setMEmail]   = useState('');
  const [mPass, setMPass]     = useState('');
  const [mConf, setMConf]     = useState('');
  const [mPhone, setMPhone]   = useState('');
  const [mBranch, setMBranch] = useState('');
  const [mMsg, setMMsg]       = useState('');
  const [selBranch, setSelBranch]   = useState('');
  const [selManager, setSelManager] = useState('');
  const [assignMsg, setAssignMsg]   = useState('');

  async function load() {
    const [d, m, b, r, a] = await Promise.all([
      api.get('/api/hq/dashboard'),
      api.get('/api/hq/branch-managers'),
      api.get('/api/hq/branches'),
      api.get('/api/hq/reports'),
      api.get('/api/hq/analytics'),
    ]);
    setData(d.data as typeof data);
    setManagers(m.data as typeof managers);
    setBranches(b.data as typeof branches);
    setReport((r.data as { report: typeof report }).report);
    setAnalytics(a.data as HQAnalytics);
  }

  useEffect(() => { void load(); }, []);

  async function createManager(e: React.FormEvent) {
    e.preventDefault();
    if (mPass !== mConf) { setMMsg('Passwords do not match.'); return; }
    try {
      await api.post('/api/hq/branch-managers', {
        name: mName, email: mEmail, password: mPass, confirmPassword: mConf,
        phone: `+44${mPhone}`, branchId: mBranch ? Number(mBranch) : undefined,
      });
      setMMsg('Branch Manager created successfully!');
      setMName(''); setMEmail(''); setMPass(''); setMConf(''); setMPhone(''); setMBranch('');
      void load();
    } catch { setMMsg('Email already in use.'); }
  }

  async function assignManager(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.patch(`/api/hq/branches/${selBranch}/manager`, { managerId: Number(selManager) });
      setAssignMsg('Manager assigned successfully!');
      void load();
    } catch { setAssignMsg('Assignment failed.'); }
  }

  async function terminateManager(id: number) {
    await api.patch(`/api/hq/branch-managers/${id}/terminate`);
    void load();
  }

  const BACKEND = 'http://localhost:3000';

  // ── Sidebar tabs ──────────────────────────────────────────────────────────
  const sidebarTabs: { id: HQTab; label: string }[] = [
    { id: 'overview',  label: 'Overview'  },
    { id: 'managers',  label: 'Managers'  },
    { id: 'reports',   label: 'Reports'   },
  ];

  return (
    <div className="flex gap-6 items-start min-h-[80vh]">

      {/* ── SIDEBAR ──────────────────────────────────────────────────────── */}
      <aside className="w-48 shrink-0 flex flex-col gap-4">
        {/* Badge */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-500 flex items-center justify-center mx-auto mb-2">
            <span className="text-amber-400 font-black text-lg">HQ</span>
          </div>
          <p className="text-white font-bold text-sm">HQ Manager</p>
          <span className="inline-block mt-1.5 px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-full uppercase tracking-wider">
            Executive Access
          </span>
        </div>

        {/* Nav */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          {sidebarTabs.map(({ id, label }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-left transition border-l-2 ${
                tab === id
                  ? 'border-red-500 bg-red-950/30 text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setTab('reports')}
          className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold text-center rounded-xl transition"
        >
          View Reports
        </button>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">

        {/* ── OVERVIEW TAB ── */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Header */}
            <div>
              <h2 className="text-2xl font-black text-white">Steakz HQ Management</h2>
              <p className="text-zinc-400 text-sm mt-1">
                Cross-branch performance aggregate · Real-time tracking
              </p>
            </div>

            {/* ── Stat cards ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Revenue',   value: `£${(analytics?.totalRevenue ?? 0).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`, sub: 'Billed orders' },
                { label: 'Total Orders',    value: String(analytics?.totalOrders ?? 0), sub: 'Completed' },
                { label: 'Avg. Ticket',     value: `£${(analytics?.avgTicket ?? 0).toFixed(2)}`, sub: 'Per order' },
                { label: 'Active Branches', value: String(data.length), sub: 'Locations' },
              ].map(({ label, value, sub }) => (
                <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                  <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-zinc-500 mb-2">{label}</p>
                  <p className="text-2xl font-black text-white leading-none">{value}</p>
                  <p className="text-xs text-zinc-600 mt-1">{sub}</p>
                </div>
              ))}
            </div>

            {/* ── Charts row ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

              {/* Revenue Trend — 2/3 width */}
              <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-white font-bold">Revenue Trend Comparison</h3>
                  <div className="flex gap-3">
                    {(analytics?.branchNames ?? []).map((name, i) => (
                      <span key={name} className="flex items-center gap-1 text-[10px] text-zinc-400">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: BRANCH_COLORS[i % BRANCH_COLORS.length] }} />
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[10px] text-zinc-600 mb-2">Last 7 days · Revenue per day (£)</p>
                {analytics && analytics.trend.length > 0 ? (
                  <TrendChart trend={analytics.trend} branchNames={analytics.branchNames} />
                ) : (
                  <div className="h-36 flex items-center justify-center text-zinc-600 text-sm">
                    No billed orders yet
                  </div>
                )}
              </div>

              {/* Customer Retention — 1/3 width */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col items-center justify-center">
                <h3 className="text-white font-bold mb-4 self-start">Customer Retention</h3>
                <DonutChart rate={analytics?.retentionRate ?? 0} label="Return Rate" size={130} />
                <div className="mt-4 w-full space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <span className="text-zinc-400">Returning</span>
                    </div>
                    <span className="text-white font-bold">{analytics?.retentionRate ?? 0}%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                      <span className="text-zinc-400">New Customers</span>
                    </div>
                    <span className="text-white font-bold">{analytics?.newRate ?? 100}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Branch Performance Indices ── */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-white font-bold">Branch Performance Indices</h3>
                  <p className="text-zinc-500 text-xs mt-0.5">
                    Efficiency = orders vs best branch · Avg Ticket = revenue ÷ orders · Revenue Share = % of total
                  </p>
                </div>
              </div>

              {(analytics?.branchPerformance ?? []).length === 0 ? (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500 text-sm">
                  No branch data yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {(analytics?.branchPerformance ?? []).map((b, i) => (
                    <div key={b.branchId} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                      {/* Branch image header */}
                      <div className="relative h-28 bg-zinc-800">
                        {b.imageUrl ? (
                          <img src={`${BACKEND}${b.imageUrl}`} alt={b.name}
                            className="w-full h-full object-cover opacity-70" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"
                            style={{ background: `linear-gradient(135deg, ${BRANCH_COLORS[i % BRANCH_COLORS.length]}30, #18181b)` }}>
                            <span className="text-4xl font-black text-white/20">{b.name.slice(0, 2).toUpperCase()}</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/40 to-transparent" />
                        <div className="absolute bottom-3 left-4">
                          <p className="text-white font-bold text-sm leading-tight">{b.name}</p>
                          <p className="text-zinc-400 text-[10px]">{b.location}</p>
                        </div>
                        <span className="absolute top-3 right-3 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded"
                          style={{ backgroundColor: `${BRANCH_COLORS[i % BRANCH_COLORS.length]}30`, color: BRANCH_COLORS[i % BRANCH_COLORS.length] }}>
                          {i === 0 ? 'FLAGSHIP' : `BRANCH ${i + 1}`}
                        </span>
                      </div>

                      {/* Metrics */}
                      <div className="p-4 grid grid-cols-3 gap-3">
                        {[
                          { label: 'Efficiency', value: `${b.efficiency}%`, color: b.efficiency >= 70 ? 'text-amber-400' : b.efficiency >= 40 ? 'text-blue-400' : 'text-red-400' },
                          { label: 'Avg Ticket',  value: `£${b.avgOrder.toFixed(0)}`, color: 'text-white' },
                          { label: 'Rev. Share',  value: `${b.revenueShare}%`, color: 'text-zinc-300' },
                        ].map(({ label, value, color }) => (
                          <div key={label} className="text-center">
                            <p className={`text-lg font-black ${color}`}>{value}</p>
                            <p className="text-[9px] font-bold uppercase tracking-wide text-zinc-600 mt-0.5">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Efficiency bar */}
                      <div className="px-4 pb-4">
                        <div className="w-full bg-zinc-800 rounded-full h-1.5">
                          <div className="h-1.5 rounded-full transition-all"
                            style={{ width: `${b.efficiency}%`, backgroundColor: BRANCH_COLORS[i % BRANCH_COLORS.length] }}
                          />
                        </div>
                        <div className="flex justify-between mt-1">
                          <span className="text-[9px] text-zinc-600">{b.totalOrders} orders · {b.staffCount} staff</span>
                          <span className="text-[9px] text-zinc-600">£{b.totalRevenue.toLocaleString('en-GB')}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* ── MANAGERS TAB ── */}
        {tab === 'managers' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-white">Branch Managers</h2>
              <p className="text-zinc-400 text-sm mt-1">Hire, assign, and manage your branch leadership team.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <SectionTitle>Hire Branch Manager</SectionTitle>
                <Msg text={mMsg} />
                <form onSubmit={createManager} className="space-y-3">
                  <input className={inputCls} placeholder="Full name" value={mName} onChange={(e) => setMName(e.target.value)} required />
                  <input className={inputCls} type="email" placeholder="Email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} required />
                  <div className="flex">
                    <span className="inline-flex items-center px-3 border border-r-0 border-zinc-700 bg-zinc-800 text-zinc-400 text-sm rounded-l-lg">+44</span>
                    <input className="flex-1 border border-zinc-700 bg-zinc-800 text-white placeholder:text-zinc-500 p-2.5 rounded-r-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-700" placeholder="9 digits" maxLength={9} value={mPhone} onChange={(e) => setMPhone(e.target.value.replace(/\D/g, '').slice(0, 9))} required />
                  </div>
                  <input className={inputCls} type="password" placeholder="Password" value={mPass} onChange={(e) => setMPass(e.target.value)} required />
                  <input className={inputCls} type="password" placeholder="Confirm password" value={mConf} onChange={(e) => setMConf(e.target.value)} required />
                  <select className={inputCls} value={mBranch} onChange={(e) => setMBranch(e.target.value)}>
                    <option value="">Assign to branch (optional)</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <button type="submit" className={btnPrimary}>Hire Manager</button>
                </form>
              </Card>

              <Card>
                <SectionTitle>Assign Manager to Branch</SectionTitle>
                <Msg text={assignMsg} />
                <form onSubmit={assignManager} className="space-y-3">
                  <select className={inputCls} value={selBranch} onChange={(e) => setSelBranch(e.target.value)} required>
                    <option value="">Select branch…</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <select className={inputCls} value={selManager} onChange={(e) => setSelManager(e.target.value)} required>
                    <option value="">Select manager…</option>
                    {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <button type="submit" className={btnPrimary}>Assign Manager</button>
                </form>

                <div className="mt-5">
                  <p className="text-sm font-semibold text-zinc-400 mb-3">Current Branch Managers</p>
                  {managers.length === 0 ? (
                    <p className="text-zinc-600 text-sm">No managers hired yet.</p>
                  ) : managers.map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-2.5 border-b border-zinc-800 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-white">{m.name}</p>
                        <p className="text-xs text-zinc-500">{m.branch?.name ?? 'Unassigned'}</p>
                      </div>
                      <button onClick={() => void terminateManager(m.id)}
                        className={`${btnSecondary} bg-red-900/50 hover:bg-red-900 text-red-400`}>
                        Terminate
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Branch overview table */}
            <Card>
              <SectionTitle>Branch Performance Overview</SectionTitle>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-zinc-800/60 border-b border-zinc-700">
                    <tr>{['Branch','Location','Manager','Senior Staff','Orders','Revenue'].map((h) => (
                      <th key={h} className="px-4 py-3 font-semibold text-zinc-400">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {data.map((b, i) => (
                      <tr key={b.branchId} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/40'}>
                        <td className="px-4 py-3 font-medium text-white">{b.branchName}</td>
                        <td className="px-4 py-3 text-zinc-400">{b.streetNumber}, {b.location}</td>
                        <td className="px-4 py-3 text-zinc-400">{b.manager?.name ?? '—'}</td>
                        <td className="px-4 py-3 text-zinc-400">{b.seniorStaff.map((s) => s.name).join(', ') || '—'}</td>
                        <td className="px-4 py-3 text-zinc-400">{b.totalOrders}</td>
                        <td className="px-4 py-3 font-bold text-amber-400">£{b.totalSales.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* ── REPORTS TAB ── */}
        {tab === 'reports' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-white">Combined Sales Report</h2>
              <p className="text-zinc-400 text-sm mt-1">Billed revenue aggregated across all branches.</p>
            </div>

            <Card>
              {report.length === 0 ? (
                <p className="text-zinc-500 text-sm">No billed orders yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-zinc-800/60 border-b border-zinc-700">
                      <tr>{['Branch','Total Orders','Total Revenue'].map((h) => (
                        <th key={h} className="px-4 py-3 font-semibold text-zinc-400">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {report.map((r, i) => (
                        <tr key={r.branch} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/40'}>
                          <td className="px-4 py-3 font-medium text-white">{r.branch}</td>
                          <td className="px-4 py-3 text-zinc-400">{r.totalOrders}</td>
                          <td className="px-4 py-3 font-bold text-amber-400">£{r.totalSales.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-zinc-600">
                      <tr>
                        <td className="px-4 py-3 font-black text-white">TOTAL</td>
                        <td className="px-4 py-3 font-black text-white">{report.reduce((s, r) => s + r.totalOrders, 0)}</td>
                        <td className="px-4 py-3 font-black text-amber-400 text-base">
                          £{report.reduce((s, r) => s + r.totalSales, 0).toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── BRANCH MANAGER DASHBOARD ──────────────────────────────────────────────────
function BranchManagerDashboard() {
  const [overview, setOverview] = useState<{ branch: { name: string; location: string; streetNumber: string; staff: Array<{ id: number; name: string; role: string; email: string }> }; todaySales: number } | null>(null);
  const [staff, setStaff]           = useState<Array<{ id: number; name: string; email: string; phone: string; role: string }>>([]);
  const [supplyOrders, setSupplyOrders] = useState<Array<{ id: number; item: string; quantity: number; status: string }>>([]);

  // Hire form
  const [hName, setHName]   = useState('');
  const [hEmail, setHEmail] = useState('');
  const [hPhone, setHPhone] = useState('');
  const [hPass, setHPass]   = useState('');
  const [hRole, setHRole]   = useState('CASHIER');
  const [hMsg, setHMsg]     = useState('');

  // Role assignment
  const [supId, setSupId]     = useState('');
  const [roleMsg, setRoleMsg] = useState('');

  // Restock approval
  const [restockMsg, setRestockMsg] = useState('');

  async function load() {
    const [ov, st, so] = await Promise.all([
      api.get('/api/branch/overview'),
      api.get('/api/branch/staff'),
      api.get('/api/branch/supply-orders'),
    ]);
    setOverview(ov.data as typeof overview);
    setStaff(st.data as typeof staff);
    setSupplyOrders(so.data as typeof supplyOrders);
  }

  useEffect(() => { void load(); }, []);

  async function approveSupplyOrder(id: number) {
    try {
      await api.patch(`/api/branch/supply-orders/${id}/approve`);
      setRestockMsg('Restock request approved!');
      setTimeout(() => setRestockMsg(''), 3000);
      void load();
    } catch { setRestockMsg('Failed to approve request.'); }
  }

  async function hireStaff(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/branch/staff', { name: hName, email: hEmail, phone: `+44${hPhone}`, password: hPass, role: hRole });
      setHMsg('Staff member hired successfully!');
      setHName(''); setHEmail(''); setHPhone(''); setHPass('');
      void load();
    } catch { setHMsg('Email already in use.'); }
  }

  async function assignSupervisor(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.patch('/api/branch/roles/chief-supervisor', { userId: Number(supId) });
      setRoleMsg('Chief Supervisor assigned!');
      void load();
    } catch { setRoleMsg('Failed.'); }
  }

  async function terminate(id: number) {
    await api.patch(`/api/branch/staff/${id}/terminate`);
    void load();
  }

  if (!overview) return <div className="text-zinc-500">Loading...</div>;

  return (
    <div className="space-y-8">
      {/* Overview stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="text-center">
          <p className="text-sm text-zinc-500 font-medium">Branch</p>
          <p className="text-lg font-bold text-white mt-1">{overview.branch.name}</p>
          <p className="text-xs text-zinc-500">{overview.branch.streetNumber}, {overview.branch.location}</p>
        </Card>
        <Card className="text-center">
          <p className="text-sm text-zinc-500 font-medium">Staff</p>
          <p className="text-3xl font-bold text-red-500 mt-1">{staff.length}</p>
        </Card>
        <Card className="text-center">
          <p className="text-sm text-zinc-500 font-medium">Today's Sales</p>
          <p className="text-3xl font-bold text-green-700 mt-1">£{overview.todaySales.toFixed(2)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Hire staff */}
        <Card>
          <SectionTitle>Hire Staff</SectionTitle>
          <Msg text={hMsg} />
          <form onSubmit={hireStaff} className="space-y-3">
            <input className={inputCls} placeholder="Full name" value={hName} onChange={(e) => setHName(e.target.value)} required />
            <input className={inputCls} type="email" placeholder="Email" value={hEmail} onChange={(e) => setHEmail(e.target.value)} required />
            <div className="flex">
              <span className="inline-flex items-center px-3 border border-r-0 border-zinc-700 bg-zinc-800 text-zinc-400 text-sm rounded-l-lg">+44</span>
              <input className="flex-1 border border-zinc-700 bg-zinc-800 text-white placeholder:text-zinc-500 p-2.5 rounded-r-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-700" placeholder="9 digits" maxLength={9} value={hPhone} onChange={(e) => setHPhone(e.target.value.replace(/\D/g, '').slice(0, 9))} required />
            </div>
            <input className={inputCls} type="password" placeholder="Password" value={hPass} onChange={(e) => setHPass(e.target.value)} required />
            <select className={inputCls} value={hRole} onChange={(e) => setHRole(e.target.value)}>
              <option value="CASHIER">Cashier / Waiter</option>
              <option value="CHEF">Chef</option>
              <option value="CHIEF_SUPERVISOR">Chief Supervisor</option>
            </select>
            <button type="submit" className={btnPrimary}>Hire</button>
          </form>
        </Card>

        {/* Role assignments + Restock requests stacked in right column */}
        <div className="space-y-6">
          <Card>
            <SectionTitle>Role Assignments</SectionTitle>
            <Msg text={roleMsg} />
            <form onSubmit={assignSupervisor} className="space-y-3">
              <label className="block text-sm font-semibold text-zinc-300">Assign Chief Supervisor</label>
              <select className={inputCls} value={supId} onChange={(e) => setSupId(e.target.value)} required>
                <option value="">Select staff member…</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
              </select>
              <button type="submit" className={btnPrimary}>Assign Chief Supervisor</button>
            </form>
          </Card>

          <Card>
            <div className="flex items-center gap-3 mb-4">
              <SectionTitle>Restock Requests</SectionTitle>
              {supplyOrders.length > 0 && (
                <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-400 text-stone-900 rounded-full">
                  {supplyOrders.length} pending
                </span>
              )}
            </div>
            <Msg text={restockMsg} />
            {supplyOrders.length === 0 ? (
              <p className="text-zinc-500 text-sm">No pending restock requests.</p>
            ) : (
              <div className="space-y-3">
                {supplyOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between border border-zinc-700 rounded-xl px-4 py-3 bg-zinc-950/40">
                    <div>
                      <p className="font-semibold text-white">{o.item}</p>
                      <p className="text-sm text-zinc-400 mt-0.5">Quantity: {o.quantity}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-900/50 text-amber-400">
                        PENDING
                      </span>
                      <button
                        onClick={() => void approveSupplyOrder(o.id)}
                        className="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white text-sm font-bold rounded-lg transition"
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Staff list */}
      <Card>
        <SectionTitle>Branch Staff ({staff.length})</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-800/60 border-b border-zinc-700">
              <tr>{['Name','Email','Phone','Role','Action'].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold text-zinc-400">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {staff.map((s, i) => (
                <tr key={s.id} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/40'}>
                  <td className="px-4 py-3 font-medium text-white">{s.name}</td>
                  <td className="px-4 py-3 text-zinc-400">{s.email}</td>
                  <td className="px-4 py-3 text-zinc-400">{s.phone}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 bg-zinc-700 text-zinc-300 rounded-full text-xs font-medium">{s.role}</span></td>
                  <td className="px-4 py-3">
                    <button onClick={() => void terminate(s.id)} className={`${btnSecondary} bg-red-100 hover:bg-red-200 text-red-700`}>Terminate</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── CHIEF SUPERVISOR DASHBOARD ────────────────────────────────────────────────
type SupMenuReq = {
  id: number; type: string; status: string;
  itemName: string | null; itemCategory: string | null;
  itemDescription: string | null; newPrice: number | null;
  rejectionReason: string | null; createdAt: string;
  requestedBy: { name: string };
  menuItem: { name: string; price: number; category: string } | null;
};

function SupervisorDashboard() {
  const [supply, setSupply]       = useState<Array<{ id: number; item: string; quantity: number; status: string }>>([]);
  const [staff, setStaff]         = useState<Array<{ id: number; name: string; role: string }>>([]);
  const [menuReqs, setMenuReqs]   = useState<SupMenuReq[]>([]);

  // Supply form
  const [sItem, setSItem]   = useState('');
  const [sQty, setSQty]     = useState('');
  const [supMsg, setSupMsg] = useState('');

  // Shift form
  const [shUser, setShUser]   = useState('');
  const [shDate, setShDate]   = useState('');
  const [shStart, setShStart] = useState('');
  const [shEnd, setShEnd]     = useState('');
  const [shMsg, setShMsg]     = useState('');

  // Menu request review
  const [reqMsg, setReqMsg]             = useState('');
  const [rejectId, setRejectId]         = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  async function load() {
    const [su, st, mr] = await Promise.all([
      api.get('/api/supervisor/supply-orders'),
      api.get('/api/supervisor/staff'),
      api.get('/api/supervisor/menu-requests'),
    ]);
    setSupply(su.data as typeof supply);
    setStaff(st.data as typeof staff);
    setMenuReqs(mr.data as SupMenuReq[]);
  }

  useEffect(() => { void load(); }, []);

  async function placeSupply(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/supervisor/supply-orders', { item: sItem, quantity: Number(sQty) });
      setSupMsg('Supply order placed!');
      setSItem(''); setSQty('');
      void load();
    } catch { setSupMsg('Failed.'); }
  }

  async function assignShift(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/supervisor/shifts', { userId: Number(shUser), date: shDate, startTime: shStart, endTime: shEnd });
      setShMsg('Shift assigned!');
      setShUser(''); setShDate(''); setShStart(''); setShEnd('');
    } catch { setShMsg('Failed.'); }
  }

  async function approveRequest(id: number) {
    setReqMsg('');
    try {
      await api.patch(`/api/supervisor/menu-requests/${id}/approve`);
      setReqMsg('Request approved — menu updated.');
      void load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setReqMsg(e.response?.data?.error || 'Failed to approve.');
    }
  }

  async function rejectRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectId) return;
    setReqMsg('');
    try {
      await api.patch(`/api/supervisor/menu-requests/${rejectId}/reject`, { rejectionReason: rejectReason });
      setReqMsg('Request rejected.');
      setRejectId(null);
      setRejectReason('');
      void load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setReqMsg(e.response?.data?.error || 'Failed to reject.');
    }
  }

  const pendingReqs = menuReqs.filter((r) => r.status === 'PENDING');

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Supply orders */}
        <Card>
          <SectionTitle>Supply Orders</SectionTitle>
          <Msg text={supMsg} />
          <form onSubmit={placeSupply} className="space-y-3 mb-4">
            <input className={inputCls} placeholder="Item (e.g. Ribeye steak)" value={sItem} onChange={(e) => setSItem(e.target.value)} required />
            <input className={inputCls} type="number" placeholder="Quantity" value={sQty} onChange={(e) => setSQty(e.target.value)} required />
            <button type="submit" className={btnPrimary}>Place Order</button>
          </form>
          <div className="space-y-2">
            {supply.map((s) => (
              <div key={s.id} className="flex justify-between items-center py-2 border-b border-zinc-800">
                <span className="text-sm text-white font-medium">{s.item}</span>
                <span className="text-sm text-zinc-400">×{s.quantity}</span>
                <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                  s.status === 'APPROVED' ? 'bg-green-900/50 text-green-400' : 'bg-amber-900/50 text-amber-400'
                }`}>{s.status}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Shift scheduling */}
        <Card>
          <SectionTitle>Shift Scheduling</SectionTitle>
          <Msg text={shMsg} />
          <form onSubmit={assignShift} className="space-y-3">
            <select className={inputCls} value={shUser} onChange={(e) => setShUser(e.target.value)} required>
              <option value="">Select staff member…</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
            </select>
            <input className={inputCls} type="date" value={shDate} onChange={(e) => setShDate(e.target.value)} required />
            <div className="grid grid-cols-2 gap-3">
              <input className={inputCls} type="time" placeholder="Start" value={shStart} onChange={(e) => setShStart(e.target.value)} required />
              <input className={inputCls} type="time" placeholder="End" value={shEnd} onChange={(e) => setShEnd(e.target.value)} required />
            </div>
            <button type="submit" className={btnPrimary}>Assign Shift</button>
          </form>
        </Card>
      </div>

      {/* ── Menu Requests from Chefs ── */}
      <Card>
        <div className="flex items-center gap-3 mb-1">
          <SectionTitle>Menu Change Requests from Chefs</SectionTitle>
          {pendingReqs.length > 0 && (
            <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-400 text-stone-900 rounded-full">
              {pendingReqs.length} pending
            </span>
          )}
        </div>
        <Msg text={reqMsg} />

        {menuReqs.length === 0 ? (
          <p className="text-zinc-500 text-sm">No requests yet.</p>
        ) : (
          <div className="space-y-4">
            {menuReqs.map((r) => (
              <div key={r.id} className={`border rounded-xl p-4 ${
                r.status === 'APPROVED' ? 'border-green-800 bg-green-900/20' :
                r.status === 'REJECTED' ? 'border-red-800 bg-red-900/20' :
                'border-amber-800 bg-amber-900/20'
              }`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Type + status badges */}
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        r.type === 'ADD' ? 'bg-blue-100 text-blue-700' :
                        r.type === 'REMOVE' ? 'bg-red-100 text-red-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {r.type === 'ADD' ? 'Add Item' : r.type === 'REMOVE' ? 'Remove Item' : 'Price Change'}
                      </span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        r.status === 'APPROVED' ? 'bg-green-900/60 text-green-400' :
                        r.status === 'REJECTED' ? 'bg-red-900/60 text-red-400' :
                        'bg-amber-900/60 text-amber-400'
                      }`}>
                        {r.status}
                      </span>
                      <span className="text-xs text-zinc-500">by {r.requestedBy.name}</span>
                    </div>

                    {/* Request details */}
                    <p className="text-sm font-semibold text-white">
                      {r.type === 'ADD'
                        ? `"${r.itemName}" — ${r.itemCategory} — £${r.newPrice?.toFixed(2)}`
                        : r.type === 'REMOVE'
                        ? `Remove "${r.menuItem?.name ?? '—'}" (${r.menuItem?.category})`
                        : `"${r.menuItem?.name ?? '—'}" → £${r.newPrice?.toFixed(2)} (currently £${r.menuItem?.price.toFixed(2)})`
                      }
                    </p>
                    {r.type === 'ADD' && r.itemDescription && (
                      <p className="text-xs text-zinc-500 mt-0.5">{r.itemDescription}</p>
                    )}
                    {r.status === 'REJECTED' && r.rejectionReason && (
                      <p className="text-xs text-red-700 mt-1 font-medium">Reason given: {r.rejectionReason}</p>
                    )}
                    <p className="text-xs text-zinc-600 mt-1">{new Date(r.createdAt).toLocaleString('en-GB')}</p>
                  </div>

                  {/* Actions — only for PENDING */}
                  {r.status === 'PENDING' && (
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => void approveRequest(r.id)}
                        className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => { setRejectId(r.id); setRejectReason(''); }}
                        className="px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold rounded-lg"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline reject form */}
                {rejectId === r.id && (
                  <form onSubmit={rejectRequest} className="mt-3 flex gap-2">
                    <textarea
                      className={`${inputCls} flex-1 resize-none h-16 text-sm`}
                      placeholder="Enter rejection reason (required)…"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      required
                    />
                    <div className="flex flex-col gap-2">
                      <button type="submit" className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg">Send</button>
                      <button type="button" onClick={() => setRejectId(null)} className="px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs font-bold rounded-lg">Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── CHEF DASHBOARD ────────────────────────────────────────────────────────────
type MenuReq = {
  id: number; type: string; status: string;
  itemName: string | null; itemCategory: string | null;
  itemDescription: string | null; newPrice: number | null;
  rejectionReason: string | null; createdAt: string;
  menuItem: { name: string; price: number; category: string } | null;
};

function ChefDashboard() {
  const [tickets, setTickets] = useState<Array<{
    orderId: number; tableNumber: number; status: string;
    items: Array<{ name: string; quantity: number }>;
    allergies: string | null; createdAt: string;
  }>>([]);
  const [menu, setMenu]         = useState<Array<{ id: number; name: string; description: string | null; price: number; category: string }>>([]);
  const [requests, setRequests] = useState<MenuReq[]>([]);
  const [images, setImages]     = useState<Array<{ id: number; filename: string; url: string }>>([]);
  const [tab, setTab]           = useState<'orders' | 'menu' | 'requests'>('orders');
  const [msg, setMsg]           = useState('');

  // Request form state
  const [reqType, setReqType]       = useState<'ADD' | 'REMOVE' | 'PRICE_CHANGE'>('ADD');
  const [reqItemId, setReqItemId]   = useState('');
  const [reqName, setReqName]       = useState('');
  const [reqDesc, setReqDesc]       = useState('');
  const [reqCat, setReqCat]         = useState('');
  const [reqPrice, setReqPrice]     = useState('');
  const [reqImageUrl, setReqImageUrl] = useState('');

  async function load() {
    const [o, m, r, img] = await Promise.all([
      api.get('/api/kitchen/orders'),
      api.get('/api/chef/menu'),
      api.get('/api/chef/menu-requests'),
      api.get('/api/chef/images'),
    ]);
    setTickets(o.data as typeof tickets);
    setMenu(m.data as typeof menu);
    setRequests(r.data as MenuReq[]);
    setImages(img.data as typeof images);
  }

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 15000);
    return () => clearInterval(t);
  }, []);

  async function updateStatus(orderId: number, status: string) {
    try {
      await api.patch(`/api/kitchen/orders/${orderId}/status`, { status });
      setMsg(`Order #${orderId} marked as ${status === 'FINISHED_COOKING' ? 'Finished Cooking' : 'Cooking'}.`);
      void load();
    } catch { setMsg('Failed to update status.'); }
  }

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/api/chef/menu-requests', {
        type:            reqType,
        menuItemId:      reqItemId   ? Number(reqItemId) : undefined,
        itemName:        reqName     || undefined,
        itemDescription: reqDesc     || undefined,
        itemCategory:    reqCat      || undefined,
        itemImageUrl:    reqImageUrl || undefined,
        newPrice:        reqPrice    ? Number(reqPrice) : undefined,
      });
      setMsg('Request submitted — awaiting supervisor approval.');
      setReqItemId(''); setReqName(''); setReqDesc(''); setReqCat(''); setReqPrice(''); setReqImageUrl('');
      void load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e.response?.data?.error || 'Failed to submit request.');
    }
  }

  const categories = Array.from(new Set(menu.map((m) => m.category))).sort();
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  function tabCls(t: string) {
    return `px-5 py-2.5 text-sm font-bold rounded-t-lg transition ${tab === t ? 'bg-zinc-800 text-white border-b-2 border-red-500' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'}`;
  }

  return (
    <div className="space-y-6">
      {/* Tab bar */}
      <div className="flex gap-2 border-b border-zinc-800">
        <button onClick={() => setTab('orders')} className={tabCls('orders')}>
          Order Queue
          <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${tab === 'orders' ? 'bg-amber-400 text-stone-900' : 'bg-zinc-700 text-zinc-400'}`}>
            {tickets.length}
          </span>
        </button>
        <button onClick={() => setTab('menu')} className={tabCls('menu')}>
          Branch Menu
        </button>
        <button onClick={() => setTab('requests')} className={tabCls('requests')}>
          Menu Requests
          {pendingCount > 0 && (
            <span className="ml-2 px-1.5 py-0.5 rounded-full text-xs bg-amber-500 text-white">{pendingCount}</span>
          )}
        </button>
      </div>

      <Msg text={msg} />

      {/* ── Order queue tab ── */}
      {tab === 'orders' && (
        tickets.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900 rounded-xl border border-zinc-800">
            <p className="text-zinc-500">No active orders in the queue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tickets.map((t) => (
              <div key={t.orderId} className="bg-zinc-900 border-2 border-zinc-700 rounded-xl overflow-hidden shadow">
                <div className="bg-zinc-800 text-white px-4 py-3 flex items-center justify-between">
                  <span className="font-black text-lg">ORDER #{t.orderId}</span>
                  <span className="text-amber-400 font-bold">TABLE {t.tableNumber}</span>
                </div>
                <div className="px-4 py-3 border-b border-zinc-700">
                  <p className="text-xs font-semibold text-zinc-500 uppercase mb-2">Items</p>
                  <ul className="space-y-1">
                    {t.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between text-sm text-white">
                        <span>{item.name}</span>
                        <span className="font-bold text-zinc-400">×{item.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`px-4 py-3 ${t.allergies ? 'bg-red-950/50 border-b-2 border-red-600' : 'bg-zinc-800/50'}`}>
                  <p className="text-xs font-semibold text-zinc-500 uppercase mb-1">Allergies</p>
                  {t.allergies
                    ? <p className="text-red-700 font-black text-base uppercase tracking-wide">⚠ {t.allergies}</p>
                    : <p className="text-zinc-500 text-sm">None declared</p>}
                </div>
                <div className="px-4 py-3">
                  <select
                    value={t.status}
                    onChange={(e) => void updateStatus(t.orderId, e.target.value)}
                    className="w-full border border-zinc-700 p-2 rounded-lg text-sm bg-zinc-800 text-white focus:outline-none focus:ring-2 focus:ring-red-700"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="COOKING">Cooking</option>
                    <option value="FINISHED_COOKING">Finished Cooking</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ── Menu tab (read-only) ── */}
      {tab === 'menu' && (
        menu.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900 rounded-xl border border-zinc-800">
            <p className="text-zinc-500">No menu items for this branch yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {categories.map((cat) => (
              <div key={cat}>
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wide">{cat}</h3>
                  <div className="flex-1 h-px bg-zinc-800" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {menu.filter((m) => m.category === cat).map((item) => (
                    <div key={item.id} className="flex justify-between items-start bg-zinc-900 border border-zinc-700 rounded-xl p-4">
                      <div className="flex-1 pr-3">
                        <p className="font-semibold text-white">{item.name}</p>
                        {item.description && <p className="text-xs text-zinc-500 mt-0.5">{item.description}</p>}
                      </div>
                      <span className="font-bold text-red-800 whitespace-nowrap">£{item.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ── Menu Requests tab ── */}
      {tab === 'requests' && (
        <div className="space-y-8">
          {/* Submit new request */}
          <Card>
            <SectionTitle>Submit Menu Change Request</SectionTitle>
            <p className="text-xs text-zinc-500 mb-4">
              Your request will be sent to the Chief Supervisor for approval before any menu changes take effect.
            </p>
            <form onSubmit={submitRequest} className="space-y-3">
              {/* Request type */}
              <div>
                <label className="block text-sm font-semibold text-zinc-300 mb-1">Request Type</label>
                <select
                  className={inputCls}
                  value={reqType}
                  onChange={(e) => { setReqType(e.target.value as typeof reqType); setReqItemId(''); setReqName(''); setReqDesc(''); setReqCat(''); setReqPrice(''); setReqImageUrl(''); }}
                >
                  <option value="ADD">Add New Item</option>
                  <option value="REMOVE">Remove Item</option>
                  <option value="PRICE_CHANGE">Change Price</option>
                </select>
              </div>

              {/* ADD fields */}
              {reqType === 'ADD' && (
                <>
                  <input className={inputCls} placeholder="Item name" value={reqName} onChange={(e) => setReqName(e.target.value)} required />
                  <input className={inputCls} placeholder="Category (e.g. Mains, Starters)" value={reqCat} onChange={(e) => setReqCat(e.target.value)} required />
                  <input className={inputCls} placeholder="Description (optional)" value={reqDesc} onChange={(e) => setReqDesc(e.target.value)} />
                  <input className={inputCls} type="number" step="0.01" placeholder="Proposed price (£)" value={reqPrice} onChange={(e) => setReqPrice(e.target.value)} required />

                  {/* Image picker */}
                  <div>
                    <label className="block text-sm font-semibold text-zinc-300 mb-1">Item Image (optional)</label>
                    <select className={inputCls} value={reqImageUrl} onChange={(e) => setReqImageUrl(e.target.value)}>
                      <option value="">No image</option>
                      {images.map((img) => (
                        <option key={img.id} value={img.url}>{img.filename.replace('.webp', '')}</option>
                      ))}
                    </select>
                    {reqImageUrl && (
                      <img
                        src={`http://localhost:3000${reqImageUrl}`}
                        alt="preview"
                        className="mt-2 h-32 w-full object-cover rounded-lg border border-zinc-700"
                      />
                    )}
                  </div>
                </>
              )}

              {/* REMOVE fields */}
              {reqType === 'REMOVE' && (
                <div>
                  <label className="block text-sm font-semibold text-zinc-300 mb-1">Select item to remove</label>
                  <select className={inputCls} value={reqItemId} onChange={(e) => setReqItemId(e.target.value)} required>
                    <option value="">Choose item…</option>
                    {menu.map((item) => (
                      <option key={item.id} value={item.id}>{item.name} — {item.category} (£{item.price.toFixed(2)})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* PRICE_CHANGE fields */}
              {reqType === 'PRICE_CHANGE' && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-300 mb-1">Select item</label>
                    <select className={inputCls} value={reqItemId} onChange={(e) => setReqItemId(e.target.value)} required>
                      <option value="">Choose item…</option>
                      {menu.map((item) => (
                        <option key={item.id} value={item.id}>{item.name} — current £{item.price.toFixed(2)}</option>
                      ))}
                    </select>
                  </div>
                  <input className={inputCls} type="number" step="0.01" placeholder="New price (£)" value={reqPrice} onChange={(e) => setReqPrice(e.target.value)} required />
                </>
              )}

              <button type="submit" className={btnPrimary}>Submit Request to Supervisor</button>
            </form>
          </Card>

          {/* Request history */}
          <Card>
            <SectionTitle>My Request History</SectionTitle>
            {requests.length === 0 ? (
              <p className="text-zinc-500 text-sm">No requests submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {requests.map((r) => (
                  <div key={r.id} className={`border rounded-xl p-4 ${
                    r.status === 'APPROVED' ? 'border-green-200 bg-green-50' :
                    r.status === 'REJECTED' ? 'border-red-200 bg-red-50' :
                    'border-amber-200 bg-amber-50'
                  }`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        {/* Request type badge */}
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full mr-2 ${
                          r.type === 'ADD' ? 'bg-blue-100 text-blue-700' :
                          r.type === 'REMOVE' ? 'bg-red-100 text-red-700' :
                          'bg-purple-100 text-purple-700'
                        }`}>
                          {r.type === 'ADD' ? 'Add Item' : r.type === 'REMOVE' ? 'Remove Item' : 'Price Change'}
                        </span>

                        {/* What the request is about */}
                        <p className="mt-1 text-sm font-semibold text-white">
                          {r.type === 'ADD'
                            ? `"${r.itemName}" — ${r.itemCategory} — £${r.newPrice?.toFixed(2)}`
                            : r.type === 'REMOVE'
                            ? `Remove "${r.menuItem?.name ?? '—'}"`
                            : `"${r.menuItem?.name ?? '—'}" → £${r.newPrice?.toFixed(2)} (was £${r.menuItem?.price.toFixed(2)})`
                          }
                        </p>
                        {r.type === 'ADD' && r.itemDescription && (
                          <p className="text-xs text-zinc-500 mt-0.5">{r.itemDescription}</p>
                        )}

                        {/* Rejection reason */}
                        {r.status === 'REJECTED' && r.rejectionReason && (
                          <p className="mt-2 text-sm text-red-700 font-medium">
                            Reason: {r.rejectionReason}
                          </p>
                        )}

                        <p className="text-xs text-zinc-600 mt-1">
                          {new Date(r.createdAt).toLocaleString('en-GB')}
                        </p>
                      </div>

                      <span className={`px-2 py-0.5 text-xs font-bold rounded-full whitespace-nowrap ${
                        r.status === 'APPROVED' ? 'bg-green-900/60 text-green-400' :
                        r.status === 'REJECTED' ? 'bg-red-900/60 text-red-400' :
                        'bg-amber-900/60 text-amber-400'
                      }`}>
                        {r.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── CASHIER / WAITER DASHBOARD ────────────────────────────────────────────────
type CustomerRequest = {
  id: number; createdAt: string;
  customer: { name: string; customerProfile: { allergies: string | null } | null } | null;
  items: Array<{ menuItemId: number; menuItem: { name: string; price: number }; quantity: number }>;
};

type ReqFormState = { tableId: string };

type PendingReservation = {
  id: number; dateTime: string; partySize: number; status: string;
  customer: { name: string };
};

type MenuItem = { id: number; name: string; price: number; category: string; description: string | null };

function FrontOfHouseDashboard() {
  const [tables, setTables]   = useState<Array<{ id: number; tableNumber: number }>>([]);
  const [orders, setOrders]   = useState<Array<{ id: number; status: string; customer: { name: string } | null; table: { tableNumber: number } | null; items: Array<{ menuItem: { name: string; price: number }; quantity: number }> }>>([]);
  const [requests, setRequests] = useState<CustomerRequest[]>([]);
  const [reservations, setReservations] = useState<PendingReservation[]>([]);
  const [bill, setBill]       = useState<{ orderId: number; orderStatus: string; tableNumber: number | null; items: Array<{ name: string; quantity: number; price: number; lineTotal: number }>; total: number } | null>(null);
  const [msg, setMsg]         = useState('');
  const [resMsg, setResMsg]   = useState('');

  // Per-request inline form state: pre-populated from customer's requested items
  const [reqForms, setReqForms] = useState<Record<number, ReqFormState>>({});

  // ── Place-order-for-customer state ──
  const [menu, setMenu]               = useState<MenuItem[]>([]);
  const [basket, setBasket]           = useState<Record<number, number>>({});
  const [orderTable, setOrderTable]   = useState('');
  const [allergyNote, setAllergyNote] = useState('');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderMsg, setOrderMsg]       = useState('');

  async function load() {
    const [t, o, r, res, m] = await Promise.all([
      api.get('/api/foh/tables'),
      api.get('/api/foh/orders'),
      api.get('/api/foh/requests'),
      api.get('/api/foh/reservations'),
      api.get('/api/foh/menu'),
    ]);
    setTables(t.data as typeof tables);
    setOrders(o.data as typeof orders);
    setRequests(r.data as CustomerRequest[]);
    setReservations(res.data as PendingReservation[]);
    setMenu(m.data as MenuItem[]);
  }

  async function approveReservation(id: number) {
    try {
      await api.patch(`/api/foh/reservations/${id}/confirm`);
      setResMsg('Reservation approved!');
      setTimeout(() => setResMsg(''), 3000);
      void load();
    } catch { setResMsg('Failed to approve reservation.'); }
  }

  useEffect(() => { void load(); }, []);

  // Sync per-request form: track only table assignment per request
  useEffect(() => {
    setReqForms((prev) => {
      const next: Record<number, ReqFormState> = {};
      requests.forEach((r) => { next[r.id] = prev[r.id] ?? { tableId: '' }; });
      return next;
    });
  }, [requests]);

  async function confirmRequest(reqId: number) {
    const form = reqForms[reqId];
    if (!form?.tableId) return;
    try {
      const res = await api.patch(`/api/foh/requests/${reqId}/confirm`, { tableId: Number(form.tableId) });
      setMsg((res.data as { message: string }).message);
      void load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e.response?.data?.error || 'Failed to confirm.');
    }
  }

  // ── Active order helpers ──
  async function markStatus(id: number, status: string) {
    await api.patch(`/api/foh/orders/${id}/status`, { status });
    void load();
  }

  async function viewBill(id: number, orderStatus: string) {
    const res = await api.get(`/api/foh/orders/${id}/bill`);
    setBill({ ...(res.data as Omit<NonNullable<typeof bill>, 'orderStatus'>), orderStatus });
  }

  // ── Place-order helpers ──
  const groupedMenu = menu.reduce<Record<string, MenuItem[]>>((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});

  const basketItems = (Object.entries(basket) as Array<[string, number]>)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ item: menu.find((m) => m.id === Number(id))!, qty }))
    .filter((x) => x.item != null);

  const orderTotal = basketItems.reduce((s, { item, qty }) => s + item.price * qty, 0);

  function adjustQty(menuItemId: number, delta: number) {
    setBasket((prev) => ({ ...prev, [menuItemId]: Math.max(0, (prev[menuItemId] ?? 0) + delta) }));
  }

  async function placeOrder() {
    const note = allergyNote.trim() || null;
    const items = basketItems.map(({ item, qty }) => ({
      menuItemId:  item.id,
      quantity:    qty,
      allergyNote: note,
    }));
    if (!orderTable || items.length === 0) return;
    try {
      await api.post('/api/foh/orders', { tableId: Number(orderTable), items });
      setOrderMsg('Order placed successfully!');
      setBasket({});
      setOrderTable('');
      setAllergyNote('');
      setShowOrderForm(false);
      setTimeout(() => setOrderMsg(''), 4000);
      void load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setOrderMsg(e.response?.data?.error || 'Failed to place order.');
    }
  }

  return (
    <div className="space-y-8">

      {/* ── Pending Reservations ── */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <SectionTitle>Pending Reservations</SectionTitle>
          {reservations.length > 0 && (
            <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-400 text-stone-900 rounded-full">
              {reservations.length} pending
            </span>
          )}
        </div>
        {resMsg && <Msg text={resMsg} />}
        {reservations.length === 0 ? (
          <p className="text-zinc-500 text-sm">No pending reservations.</p>
        ) : (
          <div className="space-y-3">
            {reservations.map((r) => (
              <div key={r.id} className="flex items-center justify-between border border-zinc-700 rounded-xl px-4 py-3 bg-zinc-950/40">
                <div>
                  <p className="font-semibold text-white">{r.customer.name}</p>
                  <p className="text-sm text-zinc-400 mt-0.5">
                    {new Date(r.dateTime).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                    {' · '}Party of {r.partySize}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-900/50 text-amber-400">
                    PENDING
                  </span>
                  <button
                    onClick={() => void approveReservation(r.id)}
                    className="px-4 py-1.5 bg-green-700 hover:bg-green-600 text-white text-sm font-bold rounded-lg transition"
                  >
                    Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Unified Order Station ── */}
      <Card>
        <div className="flex items-center gap-3 mb-6">
          <SectionTitle>Order Station</SectionTitle>
          {requests.length > 0 && (
            <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-400 text-stone-900 rounded-full">
              {requests.length} waiting
            </span>
          )}
        </div>

        {msg && <Msg text={msg} />}

        {/* Customer requests — each with inline item checklist + table + confirm */}
        {requests.length > 0 && (
          <div className="space-y-4 mb-8">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Customer Requests</p>
            {requests.map((r) => {
              const form = reqForms[r.id] ?? { tableId: '' };
              const allergies = r.customer?.customerProfile?.allergies;
              const total = r.items.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);
              const canConfirm = !!form.tableId;

              return (
                <div key={r.id} className={`border-2 rounded-xl overflow-hidden ${allergies ? 'border-red-600' : 'border-zinc-700'}`}>
                  {/* Header */}
                  <div className={`px-4 py-3 flex items-center justify-between gap-4 ${allergies ? 'bg-red-950/50' : 'bg-zinc-800/50'}`}>
                    <div>
                      <span className="font-bold text-white">{r.customer?.name ?? 'Guest'}</span>
                      <span className="ml-2 text-xs text-zinc-500">
                        {new Date(r.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {allergies && (
                      <span className="text-xs font-black text-red-700 uppercase tracking-wide shrink-0">⚠ {allergies}</span>
                    )}
                  </div>

                  <div className="px-4 py-4 space-y-4">
                    {/* Read-only item list — cannot be altered */}
                    <div className="space-y-1">
                      {r.items.map((item) => (
                        <div key={item.menuItemId} className="flex items-center justify-between text-sm px-1 py-1">
                          <span className="text-zinc-300">× {item.quantity} {item.menuItem.name}</span>
                          <span className="font-semibold text-white">£{(item.menuItem.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between text-sm font-black text-white pt-2 mt-1 border-t border-zinc-700 px-1">
                        <span>Total</span>
                        <span>£{total.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Table selector */}
                    <select
                      className={inputCls}
                      value={form.tableId}
                      onChange={(e) => setReqForms((prev) => ({ ...prev, [r.id]: { tableId: e.target.value } }))}
                    >
                      <option value="">Assign a table…</option>
                      {tables.map((t) => <option key={t.id} value={t.id}>Table {t.tableNumber}</option>)}
                    </select>

                    {/* Single confirm button */}
                    <button
                      onClick={() => void confirmRequest(r.id)}
                      disabled={!canConfirm}
                      className={`w-full py-2.5 font-bold rounded-lg transition text-sm ${
                        canConfirm
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      {canConfirm ? 'Confirm to Kitchen' : 'Assign a table to confirm'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </Card>

      {/* ── Place Order for Customer ── */}
      <Card>
        <div className="flex items-center justify-between mb-2">
          <SectionTitle>Place Order for Customer</SectionTitle>
          <button
            onClick={() => { setShowOrderForm((v) => !v); setBasket({}); setOrderTable(''); setAllergyNote(''); }}
            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-stone-900 text-sm font-bold rounded-lg transition shrink-0"
          >
            {showOrderForm ? 'Close' : '+ New Order'}
          </button>
        </div>

        {orderMsg && <Msg text={orderMsg} />}

        {showOrderForm && (
          <div className="mt-4 space-y-5">
            {/* Table selector */}
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-400 mb-2">Select Table</p>
              <select
                className={inputCls}
                value={orderTable}
                onChange={(e) => setOrderTable(e.target.value)}
              >
                <option value="">Choose a table…</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>Table {t.tableNumber}</option>
                ))}
              </select>
            </div>

            {/* Allergy / dietary note */}
            <div className="border border-red-800 rounded-xl p-4 bg-red-950/30">
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-red-400 mb-1 flex items-center gap-1.5">
                <span>⚠</span> Customer Allergy / Dietary Note
              </p>
              <p className="text-xs text-zinc-500 mb-3">Ask the customer if they have any allergies or dietary requirements. This note is sent with every item to the kitchen.</p>
              <textarea
                value={allergyNote}
                onChange={(e) => setAllergyNote(e.target.value)}
                placeholder="e.g. Nut allergy, lactose intolerant, no gluten…"
                rows={2}
                className="w-full border border-red-700 p-2.5 rounded-lg bg-zinc-900 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 text-sm resize-none"
              />
            </div>

            {/* Menu grouped by category */}
            {Object.keys(groupedMenu).length === 0 ? (
              <p className="text-zinc-500 text-sm">No menu items available.</p>
            ) : (
              <div className="space-y-6">
                {Object.entries(groupedMenu).map(([category, items]) => (
                  <div key={category}>
                    <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-400 mb-3">{category}</p>
                    <div className="space-y-2">
                      {items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between border border-zinc-700 rounded-lg px-4 py-3 bg-zinc-950/40">
                          <div className="min-w-0 mr-3">
                            <p className="font-medium text-white text-sm truncate">{item.name}</p>
                            <p className="text-amber-400 text-xs font-bold">£{item.price.toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => adjustQty(item.id, -1)}
                              className="w-7 h-7 bg-zinc-700 hover:bg-zinc-600 text-white rounded-full flex items-center justify-center font-bold text-base leading-none"
                            >−</button>
                            <span className="w-6 text-center text-white font-bold text-sm">{basket[item.id] ?? 0}</span>
                            <button
                              onClick={() => adjustQty(item.id, 1)}
                              className="w-7 h-7 bg-red-700 hover:bg-red-600 text-white rounded-full flex items-center justify-center font-bold text-base leading-none"
                            >+</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Basket summary + submit */}
            {basketItems.length > 0 && (
              <div className="border-t border-zinc-700 pt-4 space-y-3">
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-400">Order Summary</p>
                <div className="space-y-1">
                  {basketItems.map(({ item, qty }) => (
                    <div key={item.id} className="flex justify-between text-sm text-zinc-300">
                      <span>× {qty} {item.name}</span>
                      <span className="font-semibold">£{(item.price * qty).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-base font-black text-white pt-2 border-t border-zinc-700 mt-2">
                    <span>Total</span>
                    <span className="text-amber-400">£{orderTotal.toFixed(2)}</span>
                  </div>
                </div>
                <button
                  onClick={() => void placeOrder()}
                  disabled={!orderTable}
                  className={`w-full py-3 font-bold rounded-lg transition text-sm ${
                    orderTable
                      ? 'bg-red-800 hover:bg-red-700 text-white'
                      : 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  {orderTable ? 'Send to Kitchen' : 'Select a table first'}
                </button>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Active orders */}
      <Card>
        <SectionTitle>Active Orders ({orders.length})</SectionTitle>
        {orders.length === 0 ? (
          <p className="text-zinc-500 text-sm">No active orders.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div key={order.id} className="border border-zinc-800 rounded-xl p-4 bg-zinc-950/40">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="font-bold text-white">Order #{order.id}</span>
                    <span className="ml-2 text-sm text-zinc-400">{order.table ? `Table ${order.table.tableNumber}` : ''}</span>
                    <p className="text-xs text-zinc-500 mt-0.5">{order.customer?.name ?? 'Guest'}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                    order.status === 'FINISHED_COOKING' ? 'bg-green-900/50 text-green-400' :
                    order.status === 'COOKING' ? 'bg-amber-900/50 text-amber-400' :
                    order.status === 'SERVED' ? 'bg-blue-900/50 text-blue-400' :
                    'bg-zinc-700 text-zinc-300'
                  }`}>{order.status}</span>
                </div>
                <ul className="text-sm text-zinc-400 mb-3 space-y-0.5">
                  {order.items.map((item, idx) => (
                    <li key={idx}>× {item.quantity} {item.menuItem.name} — £{(item.menuItem.price * item.quantity).toFixed(2)}</li>
                  ))}
                </ul>
                <div className="flex gap-2 flex-wrap">
                  {order.status === 'FINISHED_COOKING' && (
                    <button onClick={() => void markStatus(order.id, 'SERVED')} className={`${btnSecondary} bg-blue-100 hover:bg-blue-200 text-blue-700`}>Mark Served</button>
                  )}
                  <button onClick={() => void viewBill(order.id, order.status)} className={`${btnSecondary} bg-zinc-800 hover:bg-zinc-700 text-zinc-300`}>View Bill</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Bill view */}
      {bill && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <SectionTitle>Bill — Order #{bill.orderId}{bill.tableNumber ? ` (Table ${bill.tableNumber})` : ''}</SectionTitle>
            <button onClick={() => setBill(null)} className="text-zinc-500 hover:text-zinc-300 text-xl font-bold">×</button>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-zinc-800/60 border-b border-zinc-700">
              <tr><th className="px-4 py-2 text-left">Item</th><th className="px-4 py-2 text-right">Qty</th><th className="px-4 py-2 text-right">Total</th></tr>
            </thead>
            <tbody>
              {bill.items.map((item, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/40'}>
                  <td className="px-4 py-2 text-white">{item.name}</td>
                  <td className="px-4 py-2 text-right text-zinc-400">{item.quantity}</td>
                  <td className="px-4 py-2 text-right font-bold text-white">£{item.lineTotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-zinc-600">
              <tr><td colSpan={2} className="px-4 py-3 font-black text-white">TOTAL</td><td className="px-4 py-3 text-right font-black text-amber-400 text-lg">£{bill.total.toFixed(2)}</td></tr>
            </tfoot>
          </table>
          {bill.orderStatus === 'SERVED' && (
            <button
              onClick={() => { void markStatus(bill.orderId, 'BILLED'); setBill(null); }}
              className="mt-4 w-full py-3 bg-green-700 hover:bg-green-600 text-white font-bold rounded-lg transition"
            >
              Issue Bill to Customer
            </button>
          )}
        </Card>
      )}
    </div>
  );
}

// ─── CUSTOMER DASHBOARD ────────────────────────────────────────────────────────
function CustomerDashboard() {
  const [profile, setProfile]         = useState<{ name: string; email: string; phone: string; customerProfile: { allergies: string | null } | null } | null>(null);
  const [reservations, setReservations] = useState<Array<{ id: number; dateTime: string; partySize: number; status: string; branch: { name: string; location: string }; table: { tableNumber: number } | null }>>([]);
  const [branches, setBranches]       = useState<Array<{ id: number; name: string; location: string }>>([]);

  // Reservation form
  const [rBranch, setRBranch] = useState('');
  const [rDate, setRDate]     = useState('');
  const [rTime, setRTime]     = useState('');
  const [rParty, setRParty]   = useState('');
  const [rMsg, setRMsg]       = useState('');

  // Allergy form
  const [allergies, setAllergies] = useState('');
  const [allergyMsg, setAllergyMsg] = useState('');

  async function load() {
    const [p, r, b] = await Promise.all([
      api.get('/api/customer/profile'),
      api.get('/api/customer/reservations'),
      api.get('/api/customer/branches'),
    ]);
    setProfile(p.data as typeof profile);
    setReservations(r.data as typeof reservations);
    setBranches(b.data as typeof branches);
    const profileData = p.data as typeof profile;
    if (profileData?.customerProfile?.allergies) {
      setAllergies(profileData.customerProfile.allergies);
    }
  }

  useEffect(() => { void load(); }, []);

  async function saveAllergies(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.put('/api/customer/profile', { allergies });
      setAllergyMsg('Allergies saved successfully!');
    } catch { setAllergyMsg('Failed to save.'); }
  }

  async function makeReservation(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/api/customer/reservations', {
        branchId: Number(rBranch),
        dateTime: `${rDate}T${rTime}`,
        partySize: Number(rParty),
      });
      setRMsg('Reservation created successfully!');
      setRBranch(''); setRDate(''); setRTime(''); setRParty('');
      void load();
    } catch { setRMsg('Failed to make reservation.'); }
  }

  return (
    <div className="space-y-8">
      {profile && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="col-span-2">
            <SectionTitle>My Account</SectionTitle>
            <p className="text-white font-semibold">{profile.name}</p>
            <p className="text-zinc-500 text-sm">{profile.email}</p>
            <p className="text-zinc-500 text-sm">{profile.phone}</p>
          </Card>
          <Card>
            <SectionTitle>Reservations</SectionTitle>
            <p className="text-3xl font-bold text-red-500">{reservations.length}</p>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Allergy management */}
        <Card>
          <SectionTitle>My Allergies</SectionTitle>
          <p className="text-xs text-zinc-500 mb-3">Your allergies are automatically added to every kitchen ticket when you order.</p>
          <Msg text={allergyMsg} />
          <form onSubmit={saveAllergies} className="space-y-3">
            <textarea
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="e.g. Nuts, Gluten, Shellfish"
              rows={3}
              className={inputCls}
            />
            <button type="submit" className={btnPrimary}>Save Allergies</button>
          </form>
        </Card>

        {/* Make reservation */}
        <Card>
          <SectionTitle>Book a Table</SectionTitle>
          <Msg text={rMsg} />
          <form onSubmit={makeReservation} className="space-y-3">
            <select className={inputCls} value={rBranch} onChange={(e) => setRBranch(e.target.value)} required>
              <option value="">Select branch…</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.location}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input className={inputCls} type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} required />
              <input className={inputCls} type="time" value={rTime} onChange={(e) => setRTime(e.target.value)} required />
            </div>
            <input className={inputCls} type="number" min={1} placeholder="Party size" value={rParty} onChange={(e) => setRParty(e.target.value)} required />
            <button type="submit" className={btnPrimary}>Reserve Table</button>
          </form>
        </Card>
      </div>

      {/* Reservations history */}
      <Card>
        <SectionTitle>My Reservations</SectionTitle>
        {reservations.length === 0 ? (
          <p className="text-zinc-500 text-sm">No reservations yet.</p>
        ) : (
          <div className="space-y-3">
            {reservations.map((r) => (
              <div key={r.id} className="flex items-center justify-between border border-zinc-800 rounded-lg p-4 bg-zinc-950/40">
                <div>
                  <p className="font-semibold text-white">{r.branch.name}</p>
                  <p className="text-sm text-zinc-400">{new Date(r.dateTime).toLocaleString('en-GB')} · Party of {r.partySize}</p>
                  {r.table && <p className="text-sm text-zinc-400">Table {r.table.tableNumber}</p>}
                </div>
                <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                  r.status === 'CONFIRMED' ? 'bg-green-900/50 text-green-400' :
                  r.status === 'CANCELLED' ? 'bg-red-900/50 text-red-400' :
                  'bg-amber-900/50 text-amber-400'
                }`}>{r.status}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

    </div>
  );
}

// ─── MAIN DASHBOARD PAGE ───────────────────────────────────────────────────────
const ROLE_LABELS: Record<string, string> = {
  ADMIN:               'System Administrator',
  HEADQUARTER_MANAGER: 'Headquarter Manager',
  BRANCH_MANAGER:      'Branch Manager',
  CHEF:                'Chef — Kitchen',
  CHIEF_SUPERVISOR:    'Chief Supervisor',
  CASHIER:             'Cashier / Waiter',
  CUSTOMER:            'Customer',
};

export default function DashboardPage() {
  const { user } = useAuth();

  if (!user) return <div className="p-6 text-zinc-500">Not logged in.</div>;

  return (
    <div className="p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Welcome, <span className="font-semibold text-zinc-200">{user.name}</span>
          </p>
        </div>
        <span className="px-4 py-1.5 bg-red-900 text-amber-300 font-bold text-sm rounded-full">
          {ROLE_LABELS[user.role] ?? user.role}
        </span>
      </div>

      {user.role === 'ADMIN'               && <AdminDashboard />}
      {user.role === 'HEADQUARTER_MANAGER' && <HQDashboard />}
      {user.role === 'BRANCH_MANAGER'      && <BranchManagerDashboard />}
      {user.role === 'CHEF'               && <ChefDashboard />}
      {user.role === 'CHIEF_SUPERVISOR'    && <SupervisorDashboard />}
      {user.role === 'CASHIER' && <FrontOfHouseDashboard />}
      {user.role === 'CUSTOMER'            && <CustomerDashboard />}
    </div>
  );
}
