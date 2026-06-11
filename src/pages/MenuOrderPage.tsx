import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const BACKEND = 'http://localhost:3000';

type MenuItem = {
  id: number; name: string; description: string | null;
  price: number; category: string; imageUrl: string | null;
};

type ReservationContext = {
  id: number; branchId: number; branchName: string;
  tableId: number | null; dateTime: string; partySize: number;
};

type OrderItem = { menuItemId: number; quantity: number };
type BillItem  = { name: string; quantity: number; price: number; lineTotal: number };

type Bill = {
  tableNumber: number | null; tableId: number | null; branchName: string;
  orderIds: number[]; representativeOrderId: number;
  items: BillItem[]; total: number; createdAt: string;
};

type Receipt = {
  branchName: string; tableNumber: number | null; paymentMethod: string;
  paidAt: string; items: BillItem[]; total: number;
};

type PayMethod = 'CARD' | 'CASH' | 'GOOGLE_PAY';

const PAY_LABELS: Record<PayMethod, string> = {
  CARD: 'Pay by Card', CASH: 'Pay with Cash', GOOGLE_PAY: 'Pay with Google Pay',
};

// ── Back arrow icon ────────────────────────────────────────────────────────────
function BackIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

export default function MenuOrderPage() {
  const [ctx,          setCtx]          = useState<ReservationContext | null>(null);
  const [menu,         setMenu]         = useState<MenuItem[]>([]);
  const [basket,       setBasket]       = useState<Record<number, number>>({});
  const [noRes,        setNoRes]        = useState(false);
  const [loading,      setLoading]      = useState(true);
  const [placing,      setPlacing]      = useState(false);
  const [msg,          setMsg]          = useState<{ text: string; ok: boolean } | null>(null);

  const [bills,        setBills]        = useState<Bill[]>([]);
  const [billsLoading, setBillsLoading] = useState(true);
  const [payingId,     setPayingId]     = useState<number | null>(null);
  const [payMethod,    setPayMethod]    = useState<PayMethod>('CARD');
  const [paying,       setPaying]       = useState(false);
  const [receipt,      setReceipt]      = useState<Receipt | null>(null);

  useEffect(() => {
    api.get('/api/customer/menu')
      .then((r) => {
        const d = r.data as { reservation: ReservationContext; menu: MenuItem[] };
        setCtx(d.reservation);
        setMenu(d.menu);
      })
      .catch((err: unknown) => {
        const e = err as { response?: { status?: number } };
        if (e.response?.status === 403) setNoRes(true);
      })
      .finally(() => setLoading(false));

    api.get('/api/customer/bills')
      .then((r) => setBills(r.data as Bill[]))
      .catch(() => {})
      .finally(() => setBillsLoading(false));
  }, []);

  function setQty(id: number, qty: number) {
    setBasket((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  async function placeOrder() {
    const items: OrderItem[] = Object.entries(basket).map(([id, qty]) => ({
      menuItemId: Number(id), quantity: qty,
    }));
    if (items.length === 0) {
      setMsg({ text: 'Please add at least one item to your order.', ok: false });
      return;
    }
    setPlacing(true);
    setMsg(null);
    try {
      await api.post('/api/customer/orders', { branchId: ctx!.branchId, items });
      setBasket({});
      setMsg({ text: 'Order request sent! A waiter will confirm your table and send it to the kitchen shortly.', ok: true });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg({ text: e.response?.data?.error || 'Failed to place order.', ok: false });
    } finally {
      setPlacing(false);
    }
  }

  async function payBill(bill: Bill) {
    setPaying(true);
    try {
      const res  = await api.post(`/api/customer/orders/${bill.representativeOrderId}/pay`, { paymentMethod: payMethod });
      const data = res.data as { receipt: Receipt };
      setReceipt(data.receipt);
      const paidIds = new Set(bill.orderIds);
      setBills((prev) => prev.filter((b) => !b.orderIds.some((id) => paidIds.has(id))));
      setPayingId(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      alert(e.response?.data?.error || 'Payment failed. Please try again.');
    } finally {
      setPaying(false);
    }
  }

  function downloadReceipt(r: Receipt) {
    const methodLabel = r.paymentMethod === 'GOOGLE_PAY' ? 'Google Pay' : r.paymentMethod === 'CARD' ? 'Card' : 'Cash';
    const tableLabel  = r.tableNumber ? `Table ${r.tableNumber}` : 'No table';
    const rows = r.items.map((i) =>
      `<tr><td style="padding:6px 12px">${i.name}</td><td style="padding:6px 12px;text-align:right">${i.quantity}</td><td style="padding:6px 12px;text-align:right">£${i.lineTotal.toFixed(2)}</td></tr>`
    ).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt — ${r.branchName} ${tableLabel}</title>
<style>body{font-family:sans-serif;max-width:400px;margin:40px auto;color:#1c1917}h1{font-size:1.2rem;font-weight:900;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin:12px 0}th{text-align:left;padding:6px 12px;background:#f5f5f4;border-bottom:2px solid #1c1917}tfoot td{border-top:2px solid #1c1917;font-weight:900}.meta{color:#78716c;font-size:0.85rem;margin-bottom:16px}</style>
</head><body>
<h1>Steakz Restaurant</h1>
<div class="meta"><div>${r.branchName} · ${tableLabel}</div><div>Paid ${new Date(r.paidAt).toLocaleString('en-GB')} via ${methodLabel}</div></div>
<table>
  <thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr><td colspan="2" style="padding:8px 12px">TOTAL</td><td style="padding:8px 12px;text-align:right;font-size:1.1rem;color:#7f1d1d">£${r.total.toFixed(2)}</td></tr></tfoot>
</table>
<p style="font-size:0.8rem;color:#a8a29e;text-align:center;margin-top:24px">Thank you for dining with us!</p>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `steakz-receipt-${r.branchName.replace(/\s+/g, '-').toLowerCase()}-table${r.tableNumber ?? 'none'}.html`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  }

  const categories  = Array.from(new Set(menu.map((m) => m.category))).sort();
  const basketTotal = Object.entries(basket).reduce((sum, [id, qty]) => {
    const item = menu.find((m) => m.id === Number(id));
    return sum + (item ? item.price * qty : 0);
  }, 0);
  const basketCount = Object.values(basket).reduce((a, b) => a + b, 0);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 text-zinc-500">Loading menu…</div>
    );
  }

  // ── No reservation ─────────────────────────────────────────────────────────
  if (noRes) {
    return (
      <div className="flex flex-col items-center justify-center py-32 px-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center text-3xl">🍽️</div>
        <h2 className="text-xl font-bold text-white">You need a reservation to order</h2>
        <p className="text-zinc-400 text-sm max-w-sm">
          Only customers with an active reservation can browse the menu and place an order online.
        </p>
        <Link
          to="/profile"
          className="mt-2 px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white font-bold rounded-lg transition"
        >
          Book a Table
        </Link>
      </div>
    );
  }

  // ── Branch display name ────────────────────────────────────────────────────
  const branchDisplay = ctx
    ? `Steakz ${ctx.branchName.replace(/branch/i, '').trim()} Branch`
    : 'Steakz';

  return (
    <div className="bg-zinc-950 min-h-screen">

      {/* ── HERO HEADER ──────────────────────────────────────────────────── */}
      <div className="relative h-52 overflow-hidden">
        <img src="/steakz-bg.webp" alt="Steakz" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30" />
        <div className="relative z-10 h-full flex flex-col justify-end px-10 pb-7">
          <Link to="/" className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white text-xs mb-3 transition w-fit">
            <BackIcon /> Back to Branches
          </Link>
          <h1 className="text-3xl font-black text-white leading-tight">{branchDisplay}</h1>
          {ctx && (
            <p className="text-white/55 text-sm mt-1">
              Precision-aged meats and artisanal preparation · Party of {ctx.partySize}
            </p>
          )}
        </div>
      </div>

      {/* ── BILLS ────────────────────────────────────────────────────────── */}
      {!billsLoading && bills.length > 0 && (
        <div className="px-10 pt-8 space-y-4">
          <h2 className="text-xl font-black text-white">Your Bill{bills.length > 1 ? 's' : ''}</h2>
          {bills.map((b) => (
            <div key={b.representativeOrderId} className="bg-zinc-900 border-2 border-amber-500 rounded-xl overflow-hidden">
              <div className="bg-amber-500 px-5 py-3 flex items-center justify-between">
                <p className="font-black text-zinc-900">
                  {b.tableNumber ? `Table ${b.tableNumber}` : `Order #${b.representativeOrderId}`} — {b.branchName}
                </p>
                <span className="text-xs font-bold text-zinc-800">{new Date(b.createdAt).toLocaleDateString('en-GB')}</span>
              </div>
              <div className="px-5 py-4">
                <table className="w-full text-sm mb-4">
                  <thead>
                    <tr className="border-b border-zinc-700">
                      <th className="py-2 text-left text-zinc-400 font-medium">Item</th>
                      <th className="py-2 text-right text-zinc-400 font-medium">Qty</th>
                      <th className="py-2 text-right text-zinc-400 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.items.map((item, i) => (
                      <tr key={i} className="border-b border-zinc-800">
                        <td className="py-2 text-zinc-200">{item.name}</td>
                        <td className="py-2 text-right text-zinc-400">{item.quantity}</td>
                        <td className="py-2 text-right font-semibold text-white">£{item.lineTotal.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-zinc-500">
                      <td colSpan={2} className="pt-3 font-black text-white text-base">TOTAL DUE</td>
                      <td className="pt-3 text-right font-black text-amber-400 text-xl">£{b.total.toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>

                {payingId === b.representativeOrderId ? (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-zinc-300">Select payment method:</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['CARD', 'CASH', 'GOOGLE_PAY'] as PayMethod[]).map((m) => (
                        <button
                          key={m}
                          onClick={() => setPayMethod(m)}
                          className={`py-2 px-3 text-xs font-bold rounded-lg border-2 transition ${
                            payMethod === m
                              ? 'border-red-600 bg-red-700 text-white'
                              : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-500'
                          }`}
                        >
                          {m === 'GOOGLE_PAY' ? 'Google Pay' : m === 'CARD' ? 'Card' : 'Cash'}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => void payBill(b)}
                        disabled={paying}
                        className="flex-1 py-2.5 bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white font-bold rounded-lg transition text-sm"
                      >
                        {paying ? 'Processing…' : `Confirm ${PAY_LABELS[payMethod]}`}
                      </button>
                      <button
                        onClick={() => setPayingId(null)}
                        disabled={paying}
                        className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-lg transition text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => { setPayingId(b.representativeOrderId); setPayMethod('CARD'); }}
                    className="w-full py-3 bg-red-700 hover:bg-red-600 text-white font-bold rounded-lg transition"
                  >
                    Pay Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── RECEIPT ──────────────────────────────────────────────────────── */}
      {receipt && (
        <div className="px-10 pt-6">
          <div className="bg-zinc-900 border border-green-700 rounded-xl overflow-hidden">
            <div className="bg-green-700 px-5 py-3 flex items-center justify-between">
              <p className="font-black text-white">Payment Confirmed — {receipt.tableNumber ? `Table ${receipt.tableNumber}` : receipt.branchName}</p>
              <button onClick={() => setReceipt(null)} className="text-green-300 hover:text-white text-xl font-bold leading-none">×</button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <div className="flex flex-wrap gap-4 text-sm text-zinc-400">
                <span>{receipt.branchName}{receipt.tableNumber ? ` · Table ${receipt.tableNumber}` : ''}</span>
                <span>Paid via {receipt.paymentMethod === 'GOOGLE_PAY' ? 'Google Pay' : receipt.paymentMethod === 'CARD' ? 'Card' : 'Cash'}</span>
                <span>{new Date(receipt.paidAt).toLocaleString('en-GB')}</span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-700">
                    <th className="py-2 text-left text-zinc-400 font-medium">Item</th>
                    <th className="py-2 text-right text-zinc-400 font-medium">Qty</th>
                    <th className="py-2 text-right text-zinc-400 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((item, i) => (
                    <tr key={i} className="border-b border-zinc-800">
                      <td className="py-2 text-zinc-200">{item.name}</td>
                      <td className="py-2 text-right text-zinc-400">{item.quantity}</td>
                      <td className="py-2 text-right font-semibold text-white">£{item.lineTotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-zinc-600">
                    <td colSpan={2} className="pt-3 font-black text-white">TOTAL PAID</td>
                    <td className="pt-3 text-right font-black text-green-400 text-xl">£{receipt.total.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
              <button
                onClick={() => downloadReceipt(receipt)}
                className="w-full py-2.5 bg-zinc-700 hover:bg-zinc-600 text-white font-bold rounded-lg transition text-sm"
              >
                Download Receipt
              </button>
              <p className="text-center text-xs text-zinc-500">Thank you for dining with Steakz!</p>
            </div>
          </div>
        </div>
      )}

      {/* ── MESSAGE BANNER ───────────────────────────────────────────────── */}
      {msg && (
        <div className={`mx-10 mt-6 px-4 py-3 rounded-lg text-sm font-medium ${
          msg.ok
            ? 'bg-green-900/40 text-green-300 border border-green-700'
            : 'bg-red-900/40 text-red-300 border border-red-700'
        }`}>
          {msg.text}
        </div>
      )}

      {/* ── MAIN: MENU + ORDER PANEL ─────────────────────────────────────── */}
      <div className="px-10 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Menu grid */}
        <div className="lg:col-span-2 space-y-10">
          {categories.map((cat) => (
            <div key={cat}>
              {/* Category heading */}
              <div className="flex items-center gap-3 mb-5">
                <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.22em] shrink-0">{cat}</h3>
                <div className="flex-1 h-px bg-zinc-800" />
              </div>

              {/* Item cards — full background image */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {menu.filter((m) => m.category === cat).map((item) => {
                  const qty = basket[item.id] ?? 0;
                  return (
                    <div
                      key={item.id}
                      className="relative h-52 rounded-xl overflow-hidden group"
                    >
                      {/* Background */}
                      {item.imageUrl ? (
                        <img
                          src={`${BACKEND}${item.imageUrl}`}
                          alt={item.name}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-zinc-800" />
                      )}

                      {/* Dark gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                      {/* Info + controls */}
                      <div className="absolute inset-0 flex flex-col justify-end p-4">
                        <p className="text-white font-bold text-sm leading-tight line-clamp-2 mb-0.5">
                          {item.name}
                        </p>
                        <p className="text-amber-400 font-black text-base">£{item.price.toFixed(2)}</p>

                        {/* Qty controls */}
                        <div className="flex items-center gap-2 mt-2">
                          {qty > 0 && (
                            <>
                              <button
                                onClick={() => setQty(item.id, qty - 1)}
                                className="w-7 h-7 rounded-full bg-zinc-700/80 hover:bg-zinc-600 text-white font-bold text-sm leading-none transition"
                              >
                                −
                              </button>
                              <span className="text-white font-bold text-sm min-w-[16px] text-center">{qty}</span>
                            </>
                          )}
                          <button
                            onClick={() => setQty(item.id, qty + 1)}
                            className="w-7 h-7 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold text-lg leading-none transition"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* ── ORDER SUMMARY ──────────────────────────────────────────────── */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="bg-zinc-800 px-5 py-4">
              <p className="font-black text-white text-lg">Your Order</p>
              <p className="text-xs text-zinc-400">{basketCount} item{basketCount !== 1 ? 's' : ''}</p>
            </div>

            <div className="px-5 py-4 space-y-2.5 min-h-[120px]">
              {basketCount === 0 ? (
                <p className="text-zinc-500 text-sm">No items selected yet.</p>
              ) : (
                Object.entries(basket).map(([id, qty]) => {
                  const item = menu.find((m) => m.id === Number(id));
                  if (!item) return null;
                  return (
                    <div key={id} className="flex justify-between items-start text-sm gap-2">
                      <span className="text-zinc-300 leading-snug">
                        {item.name}
                        <span className="text-zinc-500 ml-1">×{qty}</span>
                      </span>
                      <span className="font-semibold text-white shrink-0">£{(item.price * qty).toFixed(2)}</span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-zinc-800 px-5 py-4 space-y-3">
              <div className="flex justify-between font-black text-white text-base">
                <span>Total</span>
                <span className="text-amber-400">£{basketTotal.toFixed(2)}</span>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Your saved allergies will be added automatically to the kitchen ticket.
              </p>
              <button
                onClick={() => void placeOrder()}
                disabled={placing || basketCount === 0}
                className="w-full py-3 bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white font-bold rounded-lg transition text-sm"
              >
                {placing ? 'Placing order…' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── EXPERIENCE SECTION — full bleed ─────────────────────────────── */}
      <div className="bg-zinc-900 px-10 py-14 mt-6">
        <div className="max-w-lg">
          <h2 className="text-3xl font-black text-white leading-tight mb-3">
            Experience the Art of<br />
            <span className="text-[#d9856a]">Steak.</span>
          </h2>
          <p className="text-zinc-400 text-sm leading-relaxed mb-6">
            Tables at our {ctx?.branchName ?? 'Steakz'} branch are highly sought after.
            Secure your evening of culinary excellence today.
          </p>
          <div className="flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-2 text-xs text-zinc-300 bg-zinc-800 px-3 py-1.5 rounded-full">
              <span className="text-amber-400">🏆</span> Fine Dining
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-zinc-300 bg-zinc-800 px-3 py-1.5 rounded-full">
              <span className="text-amber-400">🕯</span> Sommelier Selection
            </span>
          </div>
        </div>
      </div>

      {/* ── FOOTER — full bleed ───────────────────────────────────────────── */}
      <footer className="bg-zinc-950 border-t border-zinc-800 px-10 pt-10 pb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <h3 className="text-amber-400 font-black text-xl tracking-widest mb-2">Steakz</h3>
            <p className="text-zinc-500 text-xs leading-relaxed">
              The pinnacle of precision-cooked steak and modern classic hospitality.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-500 mb-3">Navigation</h4>
            <div className="space-y-2 text-zinc-500 text-xs">
              <div className="hover:text-zinc-300 transition cursor-default">Locations</div>
              <div className="hover:text-zinc-300 transition cursor-default">Our Story</div>
              <div className="hover:text-zinc-300 transition cursor-default">Gift Cards</div>
            </div>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-500 mb-3">Legal</h4>
            <div className="space-y-2 text-zinc-500 text-xs">
              <div className="hover:text-zinc-300 transition cursor-default">Privacy Policy</div>
              <div className="hover:text-zinc-300 transition cursor-default">Terms of Service</div>
              <div className="hover:text-zinc-300 transition cursor-default">Cookie Policy</div>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-500 mb-3">Contact</h4>
            <div className="space-y-2 text-zinc-500 text-xs">
              <div>info@steakzgroup.com</div>
              <div>+1 (212) 555-0188</div>
              <div className="flex gap-2 mt-2">
                {/* Globe */}
                <button className="w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition">
                  <svg className="w-3 h-3 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {/* Chat bubble */}
                <button className="w-6 h-6 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center transition">
                  <svg className="w-3 h-3 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-5 text-center text-zinc-600 text-[11px]">
          © 2024 Steakz Group. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
