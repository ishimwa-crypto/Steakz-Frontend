import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute   from './components/ProtectedRoute';
import AuthPage         from './pages/AuthPage';
import BranchesPage     from './pages/BranchesPage';
import BranchMenuPage   from './pages/BranchMenuPage';
import DashboardPage    from './pages/DashboardPage';
import ProfilePage      from './pages/ProfilePage';
import MenuOrderPage    from './pages/MenuOrderPage';
import NotFoundPage     from './pages/NotFoundPage';

const ROLE_LABELS: Record<string, string> = {
  ADMIN:                'Admin',
  HEADQUARTER_MANAGER:  'HQ Manager',
  BRANCH_MANAGER:       'Branch Manager',
  CHEF:                 'Chef',
  CHIEF_SUPERVISOR:     'Chief Supervisor',
  CASHIER:              'Cashier / Waiter',
  CUSTOMER:             'Customer',
};

function NavBar() {
  const { user, logout } = useAuth();

  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-red-900 border-b-4 border-amber-500">
      <div className="flex items-center gap-6">
        <Link to="/" className="text-amber-400 text-2xl font-black tracking-widest hover:text-amber-300 transition">
          STEAKZ
        </Link>
        {user && (
          <Link to="/dashboard" className="text-amber-100 hover:text-amber-300 font-medium text-sm transition">
            Dashboard
          </Link>
        )}
        {user?.role === 'CUSTOMER' && (
          <Link to="/menu" className="text-amber-100 hover:text-amber-300 font-medium text-sm transition">
            Menu
          </Link>
        )}
        {user?.role === 'CUSTOMER' && (
          <Link to="/profile" className="text-amber-100 hover:text-amber-300 font-medium text-sm transition">
            My Profile
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <span className="text-amber-200 text-sm">{user.name}</span>
            <span className="px-2 py-0.5 bg-amber-500 text-red-900 text-xs font-bold rounded-full">
              {ROLE_LABELS[user.role] ?? user.role}
            </span>
            <button
              onClick={logout}
              className="px-3 py-1.5 text-sm bg-red-700 hover:bg-red-600 text-white font-medium rounded transition"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login"    className="text-amber-100 hover:text-amber-300 font-medium text-sm transition">Login</Link>
            <Link to="/register" className="px-3 py-1.5 text-sm bg-amber-500 hover:bg-amber-400 text-red-900 font-bold rounded transition">
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

function SiteFooter() {
  return (
    <footer className="bg-zinc-950 border-t border-zinc-800">
      <div className="px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-6">
          <div className="col-span-2 md:col-span-1">
            <h4 className="text-amber-400 font-black text-xl tracking-widest mb-2">Steakz</h4>
            <p className="text-zinc-500 text-xs leading-relaxed">
              The gold standard in steakhouse performance and management excellence.
            </p>
          </div>

          <div>
            <h5 className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-400 mb-3">Company</h5>
            <div className="space-y-2 text-zinc-500 text-xs">
              <div className="hover:text-zinc-300 transition cursor-default">Careers</div>
              <div className="hover:text-zinc-300 transition cursor-default">Contact Us</div>
            </div>
          </div>

          <div>
            <h5 className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-400 mb-3">Legal</h5>
            <div className="space-y-2 text-zinc-500 text-xs">
              <div className="hover:text-zinc-300 transition cursor-default">Privacy Policy</div>
              <div className="hover:text-zinc-300 transition cursor-default">Terms of Service</div>
            </div>
          </div>

          <div>
            <h5 className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-400 mb-3">System Status</h5>
            <div className="flex items-center gap-2 text-xs text-green-400">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              All Systems Nominal
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-5 text-center text-zinc-600 text-[11px]">
          © 2024 Steakz Group. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

const AUTH_PATHS = ['/login', '/register'];

function AppRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isAuthPage = AUTH_PATHS.includes(location.pathname);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-amber-800">
        Loading...
      </div>
    );
  }

  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/login"    element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <NavBar />
      <div className="flex-1">
        <Routes>
          <Route path="/"             element={<BranchesPage />} />
          <Route path="/branches/:id" element={<div className="px-6 pb-6"><BranchMenuPage /></div>} />
          <Route path="/dashboard"    element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          } />
          <Route path="/profile"      element={
            <div className="px-6 pb-6">
              <ProtectedRoute allowedRoles={['CUSTOMER']}>
                <ProfilePage />
              </ProtectedRoute>
            </div>
          } />
          <Route path="/menu"         element={
            <ProtectedRoute allowedRoles={['CUSTOMER']}>
              <MenuOrderPage />
            </ProtectedRoute>
          } />
          <Route path="/404" element={<div className="px-6 pb-6"><NotFoundPage /></div>} />
          <Route path="*"    element={<Navigate to="/404" replace />} />
        </Routes>
      </div>
      {user?.role !== 'ADMIN' && <SiteFooter />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
