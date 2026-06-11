import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

type Tab = 'details' | 'allergies' | 'history';

interface ProfileData {
  id: number; name: string; email: string; phone: string;
  customerProfile: { allergies: string | null } | null;
}

interface Order {
  id:        number;
  status:    string;
  branch:    { name: string };
  table:     { tableNumber: number } | null;
  items:     Array<{ menuItem: { name: string; price: number }; quantity: number }>;
  createdAt: string;
}

const STATUS_STYLE: Record<string, string> = {
  REQUESTED:        'bg-zinc-700/60 text-zinc-300',
  PENDING:          'bg-zinc-700/60 text-zinc-300',
  COOKING:          'bg-amber-900/50 text-amber-400',
  FINISHED_COOKING: 'bg-blue-900/50 text-blue-400',
  SERVED:           'bg-green-900/50 text-green-300',
  BILLED:           'bg-green-800/60 text-green-300',
};
const STATUS_LABEL: Record<string, string> = {
  REQUESTED: 'Requested', PENDING: 'Pending', COOKING: 'Cooking',
  FINISHED_COOKING: 'Ready', SERVED: 'Served', BILLED: 'Confirmed',
};

function orderRef(id: number) { return `#STK-${String(id).padStart(5, '0')}`; }
function orderTotal(o: Order) { return o.items.reduce((s, i) => s + i.menuItem.price * i.quantity, 0); }

// ── Sidebar icons ──────────────────────────────────────────────────────────────
const UserIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);
const HistoryIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const AllergyIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

const TABS: { id: Tab; label: string; Icon: () => React.ReactElement }[] = [
  { id: 'details',   label: 'Personal Details', Icon: UserIcon },
  { id: 'history',   label: 'Order History',    Icon: HistoryIcon },
  { id: 'allergies', label: 'Allergies',        Icon: AllergyIcon },
];

// ── Field row ─────────────────────────────────────────────────────────────────
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-6 py-4 border-b border-zinc-800 last:border-0">
      <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-zinc-500 mb-1">{label}</p>
      <p className="text-white text-sm">{value || '—'}</p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user } = useAuth();
  const [tab,    setTab]    = useState<Tab>('details');
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [allergies, setAllergies] = useState('');
  const [allergyMsg, setAllergyMsg] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    api.get('/api/customer/profile')
      .then((res) => {
        const data = res.data as ProfileData;
        setProfile(data);
        if (data.customerProfile?.allergies) setAllergies(data.customerProfile.allergies);
      })
      .catch(() => {});

    api.get('/api/customer/orders')
      .then((res) => setOrders(res.data as Order[]))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, []);

  async function handleSaveAllergies(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.put('/api/customer/profile', { allergies });
      setAllergyMsg('Allergies saved successfully!');
      setTimeout(() => setAllergyMsg(''), 3000);
    } catch {
      setAllergyMsg('Failed to save allergies.');
    }
  }

  return (
    <div className="min-h-screen py-8 flex gap-6 items-start">

      {/* ── SIDEBAR ────────────────────────────────────────────────────────── */}
      <aside className="w-52 shrink-0 flex flex-col gap-4">

        {/* Member card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-500 flex items-center justify-center mx-auto mb-3">
            <span className="text-amber-400 text-xl">🏆</span>
          </div>
          <p className="text-white font-bold text-sm leading-snug">{profile?.name ?? user?.name ?? '—'}</p>
          <p className="text-zinc-500 text-[10px] mt-0.5 break-all">{profile?.email ?? ''}</p>
          <span className="inline-block mt-2 px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-full uppercase tracking-wider">
            Gold Status
          </span>
        </div>

        {/* Tab navigation */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-left transition border-l-2 ${
                tab === id
                  ? 'border-red-500 bg-red-950/30 text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>

        {/* Book a Table */}
        <Link
          to="/dashboard"
          className="w-full py-2.5 bg-red-700 hover:bg-red-600 text-white text-sm font-bold text-center rounded-xl transition block"
        >
          Book a Table
        </Link>
      </aside>

      {/* ── MAIN CONTENT ───────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        <div className="mb-7">
          <h1 className="text-3xl font-black text-white">Dashboard</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Welcome back, {profile?.name ?? user?.name}. Manage your dining profile and past culinary experiences.
          </p>
        </div>

        {/* ── PERSONAL DETAILS ── */}
        {tab === 'details' && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
              <h2 className="text-white font-bold">Personal Details</h2>
              <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <Field label="Full Name"      value={profile?.name  ?? user?.name  ?? ''} />
            <Field label="Email Address"  value={profile?.email ?? ''} />
            <Field label="Phone"          value={profile?.phone ?? ''} />
            <div className="px-6 py-4">
              <p className="text-[10px] font-bold tracking-[0.15em] uppercase text-zinc-500 mb-1">Account Role</p>
              <span className="inline-block px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs font-bold rounded-full uppercase">
                {user?.role ?? '—'}
              </span>
            </div>
          </div>
        )}

        {/* ── ALLERGY SETTINGS ── */}
        {tab === 'allergies' && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 px-6 py-4 border-b border-zinc-800">
              <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h2 className="text-white font-bold">Allergy Settings</h2>
            </div>
            <div className="px-6 py-6">
              <p className="text-zinc-400 text-sm mb-6">
                Your safety is our priority. These restrictions are flagged to our chefs for every reservation you make.
              </p>

              {allergyMsg && (
                <div className={`mb-5 px-4 py-3 rounded-lg text-sm font-medium ${
                  allergyMsg.includes('success')
                    ? 'bg-green-900/40 text-green-400 border border-green-700'
                    : 'bg-red-900/40 text-red-400 border border-red-700'
                }`}>
                  {allergyMsg}
                </div>
              )}

              <form onSubmit={handleSaveAllergies} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold tracking-[0.15em] uppercase text-zinc-500 mb-2">
                    Additional Notes for Chef
                  </label>
                  <textarea
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="e.g. Peanuts, Shellfish, Gluten, Dairy…"
                    rows={4}
                    className="w-full bg-zinc-800 border border-zinc-700 text-white placeholder:text-zinc-500 px-4 py-3 rounded-lg focus:outline-none focus:border-red-600 transition text-sm resize-none"
                  />
                  <p className="text-zinc-600 text-xs mt-1.5">Separate multiple allergies with commas.</p>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white font-bold rounded-lg transition text-sm"
                >
                  Save Allergy Settings
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ── ORDER HISTORY ── */}
        {tab === 'history' && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800">
              <h2 className="text-white font-bold">Order History</h2>
              <p className="text-zinc-500 text-xs mt-0.5">Review your past steaks and experiences.</p>
            </div>

            {loadingOrders ? (
              <div className="px-6 py-12 text-center text-zinc-500 text-sm">Loading orders…</div>
            ) : orders.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="text-zinc-500 text-sm">You have no order history yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-800/50">
                      {['Order ID', 'Date', 'Branch / Table', 'Menu Items', 'Total', 'Status'].map((h) => (
                        <th key={h} className={`px-4 py-3 text-[10px] font-bold tracking-[0.13em] uppercase text-zinc-500 ${h === 'Total' ? 'text-right' : h === 'Status' ? 'text-center' : 'text-left'}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {orders.map((order) => {
                      const sStyle = STATUS_STYLE[order.status] ?? 'bg-zinc-700 text-zinc-300';
                      const sLabel = STATUS_LABEL[order.status] ?? order.status;
                      const itemNames = order.items.map((i) => `${i.menuItem.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ');
                      return (
                        <tr key={order.id} className="hover:bg-zinc-800/40 transition group">
                          <td className="px-4 py-3.5 font-mono text-amber-400 text-xs whitespace-nowrap">
                            {orderRef(order.id)}
                          </td>
                          <td className="px-4 py-3.5 text-zinc-400 whitespace-nowrap">
                            {new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="px-4 py-3.5 text-zinc-300 whitespace-nowrap">
                            {order.branch.name}{order.table ? ` · T${order.table.tableNumber}` : ''}
                          </td>
                          <td className="px-4 py-3.5 text-zinc-300 max-w-[200px] truncate" title={itemNames}>
                            {itemNames}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-white whitespace-nowrap">
                            £{orderTotal(order).toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full whitespace-nowrap ${sStyle}`}>
                              {sLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
