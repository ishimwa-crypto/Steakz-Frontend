import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const BRANCH_RESTRICTED_ROLES = ['CASHIER', 'CHIEF_SUPERVISOR', 'BRANCH_MANAGER', 'CHEF'];
const BRANCH_IMGS = ['/steak-1.webp', '/steak-2.webp', '/steak-3.webp', '/steakz-bg.webp'];

const BACKEND = 'http://localhost:3000';

interface Branch {
  id:           number;
  name:         string;
  location:     string;
  streetNumber: string;
  imageUrl:     string | null;
  _count:       { menuItems: number };
}

// ── Icon helpers ──────────────────────────────────────────────────────────────
function SearchIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
    </svg>
  );
}

export default function BranchesPage() {
  const navigate        = useNavigate();
  const { user }        = useAuth();
  const destinationsRef = useRef<HTMLDivElement>(null);

  // Staff see only their own branch
  useEffect(() => {
    if (user && BRANCH_RESTRICTED_ROLES.includes(user.role) && user.branchId) {
      navigate(`/branches/${user.branchId}`, { replace: true });
    }
  }, [user, navigate]);

  const [branches,  setBranches]  = useState<Branch[]>([]);
  const [search,    setSearch]    = useState('');
  const [searchInput, setInput]   = useState('');
  const [page,      setPage]      = useState(1);
  const [totalPages, setTotal]    = useState(1);
  const [loading,   setLoading]   = useState(false);

  async function fetchBranches(targetPage: number, q: string) {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page: targetPage };
      if (q) params['search'] = q;
      const res  = await api.get('/api/public/branches', { params });
      const data = res.data as { branches: Branch[]; currentPage: number; totalPages: number };
      setBranches(data.branches);
      setPage(data.currentPage);
      setTotal(data.totalPages);
    } catch {
      setBranches([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void fetchBranches(page, search); }, [page, search]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  }

  function handleClear() {
    setInput('');
    setSearch('');
    setPage(1);
  }

  function handleExploreMenu() {
    if (user?.role === 'CUSTOMER') {
      navigate('/menu');
    } else if (!user) {
      navigate('/login');
    } else {
      destinationsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleReserve() {
    if (!user) {
      navigate('/register');
    } else if (user.role === 'CUSTOMER') {
      navigate('/profile');
    }
  }

  return (
    <div>

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <div className="relative h-[480px] overflow-hidden">
        <img
          src="/steakz-bg.webp"
          alt="Steakz hero"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />

        <div className="relative z-10 h-full flex flex-col justify-center px-14">
          <p className="text-amber-400 text-[10px] font-bold tracking-[0.3em] uppercase mb-4">
            Established 1924
          </p>
          <h1 className="text-5xl font-black text-white leading-tight mb-4 max-w-lg">
            The Art of the{' '}
            <span className="text-[#d9856a]">Perfect Sear</span>
          </h1>
          <p className="text-white/65 text-sm max-w-sm leading-relaxed mb-8">
            Experience uncompromising quality and heritage craftsmanship. We source only
            the finest dry-aged cuts, prepared with scientific precision and artful
            sophistication.
          </p>
          <div className="flex gap-3">
            <button
              onClick={handleExploreMenu}
              className="px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-widest rounded transition"
            >
              Explore Menu
            </button>
          </div>
        </div>
      </div>

      {/* ── OUR PRIME DESTINATIONS ───────────────────────────────────────── */}
      <div ref={destinationsRef} className="bg-zinc-950 px-10 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-black text-white">Our Prime Destinations</h2>
            <p className="text-zinc-400 text-sm mt-1">
              Each location offers a unique architectural expression of the Steakz legacy.
            </p>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-1.5 shrink-0">
            <input
              value={searchInput}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Find a location near you..."
              className="border border-zinc-700 px-3 py-2 rounded-lg bg-zinc-900 text-white placeholder:text-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-red-700 w-52"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-stone-900 rounded-lg transition"
              title="Search"
            >
              <SearchIcon />
            </button>
            {search && (
              <button
                type="button"
                onClick={handleClear}
                className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-lg transition"
              >
                Clear
              </button>
            )}
          </form>
        </div>

        {search && (
          <p className="text-sm text-zinc-400 mb-4">
            Results for <span className="font-semibold text-zinc-200">"{search}"</span>
          </p>
        )}

        {/* Branch Cards */}
        {loading ? (
          <div className="text-center py-16 text-zinc-500 text-sm">Loading branches…</div>
        ) : branches.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900 rounded-xl border border-zinc-800">
            <p className="text-zinc-400">No branches found.</p>
            {search && (
              <button onClick={handleClear} className="mt-3 text-red-400 font-semibold hover:underline text-sm">
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
            {branches.map((branch, idx) => (
              <div
                key={branch.id}
                className="rounded-xl overflow-hidden shadow-md bg-stone-900 flex flex-col hover:shadow-xl transition-shadow"
              >
                {/* Card photo */}
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={branch.imageUrl ? `${BACKEND}${branch.imageUrl}` : BRANCH_IMGS[idx % BRANCH_IMGS.length]}
                    alt={branch.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  {idx === 0 && branches.length > 1 && (
                    <span className="absolute top-3 left-3 bg-amber-500 text-stone-900 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded">
                      Featured
                    </span>
                  )}
                </div>

                {/* Card body */}
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="text-white font-bold text-base mb-0.5">{branch.name}</h3>
                  <p className="text-stone-400 text-xs mb-1">
                    {branch.streetNumber}, {branch.location}
                  </p>
                  <p className="text-stone-500 text-[11px] mb-4">
                    {branch._count.menuItems} menu items available
                  </p>

                  <div className="mt-auto flex gap-2">
                    {(!user || user.role === 'CUSTOMER') && (
                      <button
                        onClick={handleReserve}
                        className="flex-1 py-2 bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider rounded transition"
                      >
                        Reserve
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/branches/${branch.id}`)}
                      className="flex-1 py-2 border border-stone-600 hover:border-amber-500 hover:text-amber-400 text-stone-300 text-[11px] font-bold uppercase tracking-wider rounded transition"
                    >
                      View Menu
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 mt-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-300 text-sm font-medium rounded-lg transition"
            >
              Previous
            </button>
            <span className="text-zinc-400 text-sm font-medium">Page {page} of {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-300 text-sm font-medium rounded-lg transition"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* ── GOLD STANDARD SERVICE ────────────────────────────────────────── */}
      <div className="bg-stone-900">
        <div className="max-w-4xl mx-auto px-10 py-14 flex flex-col md:flex-row gap-10 items-center">
          <div className="flex-1">
            <h2 className="text-2xl font-black text-white mb-3">The Gold Standard Service</h2>
            <p className="text-stone-400 text-sm leading-relaxed mb-6">
              Join our Premium Loyalty Program and unlock exclusive dry-aged reserves, priority
              booking, and invitation-only tasting events with our Executive Chefs.
            </p>
            <div className="space-y-3 mb-8">
              <div className="flex items-start gap-3 text-stone-300 text-sm">
                <span className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-3 h-3 text-stone-900" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                VIP Preference Tracking for Allergen Safety
              </div>
              <div className="flex items-start gap-3 text-stone-300 text-sm">
                <span className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shrink-0 mt-0.5 text-stone-900 text-[10px]">
                  ★
                </span>
                Access to Private Dining Vaults
              </div>
            </div>
          </div>

          <div className="w-72 h-56 rounded-xl overflow-hidden shrink-0 shadow-2xl">
            <img src="/red-wine.webp" alt="Fine wine" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>

    </div>
  );
}
