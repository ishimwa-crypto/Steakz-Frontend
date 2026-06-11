import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const BRANCH_RESTRICTED_ROLES = ['CASHIER', 'CHIEF_SUPERVISOR', 'BRANCH_MANAGER', 'CHEF'];

interface MenuItem {
  id:          number;
  name:        string;
  description: string | null;
  price:       number;
  category:    string;
}

interface Branch {
  id:          number;
  name:        string;
  location:    string;
  streetNumber: string;
  menuItems:   MenuItem[];
}

export default function BranchMenuPage() {
  const { id }              = useParams<{ id: string }>();
  const navigate            = useNavigate();
  const { user }            = useAuth();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);

  // Redirect staff to their own branch if they try to view another
  useEffect(() => {
    if (user && BRANCH_RESTRICTED_ROLES.includes(user.role) && user.branchId) {
      if (String(user.branchId) !== String(id)) {
        navigate(`/branches/${user.branchId}`, { replace: true });
        return;
      }
    }
  }, [user, id, navigate]);

  useEffect(() => {
    api.get<Branch>(`/api/public/branches/${id}`)
      .then((res) => setBranch(res.data))
      .catch(() => setBranch(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-6 text-stone-500">Loading menu...</div>;
  }

  if (!branch) {
    return (
      <div className="p-6 text-center text-stone-500">
        <p className="text-lg">Branch not found.</p>
        <button onClick={() => window.history.back()} className="mt-3 text-red-800 font-semibold hover:underline">
          ← Go back
        </button>
      </div>
    );
  }

  // Group menu items by category
  const categories = Array.from(new Set(branch.menuItems.map((m) => m.category))).sort();

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => window.history.back()}
        className="mb-5 flex items-center gap-1 text-red-800 hover:text-red-600 font-semibold text-sm transition"
      >
        ← Back to Branches
      </button>

      {/* Branch header */}
      <div className="bg-red-900 text-white rounded-2xl p-6 mb-8">
        <h1 className="text-3xl font-black tracking-wide text-amber-400">{branch.name}</h1>
        <p className="text-amber-200 mt-1 text-sm">
          {branch.streetNumber}, {branch.location}
        </p>
      </div>

      {/* Menu */}
      {branch.menuItems.length === 0 ? (
        <div className="text-center py-12 bg-stone-50 rounded-xl border border-stone-200">
          <p className="text-stone-500">No menu items available at this branch.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-lg font-bold text-stone-800">{cat}</h2>
                <div className="flex-1 h-px bg-stone-200" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {branch.menuItems
                  .filter((m) => m.category === cat)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-start bg-white border border-stone-200 rounded-xl p-4 hover:shadow-sm transition"
                    >
                      <div className="flex-1 pr-4">
                        <p className="font-semibold text-stone-800">{item.name}</p>
                        {item.description && (
                          <p className="text-sm text-stone-500 mt-1">{item.description}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-red-800">
                          £{item.price.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
