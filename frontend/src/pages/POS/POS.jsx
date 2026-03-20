import React, { useState, useRef, useEffect, useCallback } from 'react';
import { productAPI, customerAPI, billingAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import PrintBill from '../../components/PrintBill/PrintBill';
import './POS.css';

export default function POS() {
  const { user } = useAuth();
  const [cart, setCart] = useState([]);
  const [scanInput, setScanInput] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [customerPhone, setCustomerPhone] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponInfo, setCouponInfo] = useState(null);
  const [payMethod, setPayMethod] = useState('CASH');
  const [amountPaid, setAmountPaid] = useState('');
  const [loyaltyRedeem, setLoyaltyRedeem] = useState(0);
  const [loading, setLoading] = useState(false);
  const [completedBill, setCompletedBill] = useState(null);
  const [showPrint, setShowPrint] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [upiTxn, setUpiTxn] = useState('');
  const scanRef = useRef();
  const storeId = user?.storeId || 1;

  useEffect(() => { scanRef.current?.focus(); }, []);

  // --- Cart math ---
  const subtotal = cart.reduce((s, i) => s + i.lineTotal, 0);
  const gstTotal = cart.reduce((s, i) => s + i.gstAmt, 0);
  const loyaltyDisc = loyaltyRedeem * 0.5;
  const grandTotal = Math.max(0, subtotal + gstTotal - couponDiscount - loyaltyDisc);
  const change = payMethod === 'CASH' ? Math.max(0, parseFloat(amountPaid || 0) - grandTotal) : 0;

  const addToCart = useCallback((product) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        if (existing.qty >= product.stockQuantity) { toast.error('Insufficient stock'); return prev; }
        return prev.map(i => i.productId === product.id ? { ...i, qty: i.qty + 1, lineTotal: calcLine(i.price, i.discPct, i.qty + 1), gstAmt: calcGst(i.price, i.discPct, i.qty + 1, i.gstPct) } : i);
      }
      const price = parseFloat(product.sellingPrice);
      const discPct = parseFloat(product.discountPercentage || 0);
      const gstPct = parseFloat(product.gstPercentage || 18);
      return [...prev, {
        productId: product.id, name: product.name, brand: product.brand,
        barcode: product.barcode, price, discPct, gstPct,
        mrp: parseFloat(product.mrp || price),
        lineTotal: calcLine(price, discPct, 1),
        gstAmt: calcGst(price, discPct, 1, gstPct),
        qty: 1, maxStock: product.stockQuantity,
      }];
    });
    setScanInput(''); setSearchResults([]);
    toast.success(`${product.name} added`, { duration: 1200 });
  }, []);

  const calcLine = (price, disc, qty) => price * (1 - disc / 100) * qty;
  const calcGst = (price, disc, qty, gst) => calcLine(price, disc, qty) * gst / 100;

  const handleScan = async (e) => {
    e.preventDefault();
    const code = scanInput.trim();
    if (!code) return;
    try {
      const res = await productAPI.scan(code, storeId);
      addToCart(res.data);
    } catch { toast.error('Product not found for: ' + code); }
    setScanInput('');
  };

  const handleSearch = async (q) => {
    setSearchQ(q);
    if (!q.trim()) { setSearchResults([]); return; }
    try {
      const res = await productAPI.getAll(storeId, { q });
      setSearchResults(res.data.content || res.data);
    } catch {}
  };

  const removeItem = (productId) => setCart(c => c.filter(i => i.productId !== productId));
  const changeQty = (productId, delta) => setCart(c => c.map(i => {
    if (i.productId !== productId) return i;
    const newQty = Math.max(1, Math.min(i.qty + delta, i.maxStock));
    return { ...i, qty: newQty, lineTotal: calcLine(i.price, i.discPct, newQty), gstAmt: calcGst(i.price, i.discPct, newQty, i.gstPct) };
  }));

  const lookupCustomer = async () => {
    if (!customerPhone.trim()) return;
    try {
      const res = await customerAPI.getByPhone(customerPhone);
      setCustomer(res.data);
      toast.success(`Customer: ${res.data.name || 'Found'} | Points: ${res.data.loyaltyPoints}`);
    } catch { toast.error('Customer not found. New customer will be created.'); setCustomer({ phone: customerPhone, loyaltyPoints: 0 }); }
  };

  const validateCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await billingAPI.validateCoupon({ code: couponCode, total: subtotal + gstTotal, storeId });
      if (res.data.valid) {
        setCouponDiscount(parseFloat(res.data.discount));
        setCouponInfo(res.data);
        toast.success(`Coupon applied! Save ₹${parseFloat(res.data.discount).toFixed(2)}`);
      } else { toast.error(res.data.error || 'Invalid coupon'); setCouponDiscount(0); setCouponInfo(null); }
    } catch {}
  };

  const handleCheckout = async () => {
    if (cart.length === 0) { toast.error('Cart is empty'); return; }
    if (payMethod === 'CASH' && parseFloat(amountPaid || 0) < grandTotal) { toast.error('Amount paid is less than total'); return; }
    setLoading(true);
    try {
      const payload = {
        storeId,
        customerId: customer?.id || null,
        items: cart.map(i => ({ productId: i.productId, quantity: i.qty })),
        paymentMethod: payMethod,
        amountPaid: parseFloat(amountPaid || grandTotal),
        couponCode: couponCode || null,
        loyaltyPointsRedeemed: loyaltyRedeem,
        upiTransactionId: upiTxn || null,
        sendWhatsapp: !!customer?.phone,
        sendEmail: !!customer?.email,
      };
      const res = await billingAPI.create(payload);
      setCompletedBill(res.data);
      setShowPrint(true);
      setShowPayModal(false);
      clearCart();
      toast.success(`Bill created: ${res.data.invoiceNumber}`);
    } catch (e) { toast.error(e.response?.data?.error || 'Billing failed'); }
    finally { setLoading(false); }
  };

  const clearCart = () => {
    setCart([]); setCustomer(null); setCustomerPhone('');
    setCouponCode(''); setCouponDiscount(0); setCouponInfo(null);
    setLoyaltyRedeem(0); setAmountPaid(''); setUpiTxn('');
    scanRef.current?.focus();
  };

  return (
    <div className="pos-page">
      {/* LEFT: Cart */}
      <div className="pos-cart">
        <div className="pos-cart-header">
          <span className="page-title">🛒 POS Terminal</span>
          <button className="btn btn-sm btn-danger" onClick={clearCart}>Clear All</button>
        </div>

        {/* Scan / Search */}
        <form onSubmit={handleScan} className="scan-form">
          <input ref={scanRef} className="form-control scan-input" placeholder="📷 Scan QR / Barcode or type product code..."
            value={scanInput} onChange={e => setScanInput(e.target.value)} autoFocus />
          <button className="btn btn-primary" type="submit">Add</button>
        </form>

        {/* Product Search */}
        <div className="search-section">
          <input className="form-control" placeholder="🔍 Search products by name, brand..."
            value={searchQ} onChange={e => handleSearch(e.target.value)} />
          {searchResults.length > 0 && (
            <div className="search-dropdown">
              {searchResults.slice(0, 8).map(p => (
                <div key={p.id} className="search-item" onClick={() => addToCart(p)}>
                  <div>
                    <div className="si-name">{p.name}</div>
                    <div className="si-meta">{p.brand} · Stock: {p.stockQuantity}</div>
                  </div>
                  <div className="si-price">
                    {p.discountPercentage > 0 && <span className="si-disc">{p.discountPercentage}% off</span>}
                    <span>₹{parseFloat(p.sellingPrice).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Items */}
        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🛒</div>
              <div className="empty-state-text">Cart is empty</div>
              <div className="empty-state-sub">Scan a QR code or search products</div>
            </div>
          ) : (
            <table className="table">
              <thead><tr><th>#</th><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead>
              <tbody>
                {cart.map((item, idx) => (
                  <tr key={item.productId}>
                    <td style={{ color: '#999', fontSize: 12 }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: '#999' }}>{item.brand} · GST: {item.gstPct}%</div>
                      {item.discPct > 0 && <span className="badge badge-success" style={{ fontSize: 10 }}>{item.discPct}% off</span>}
                    </td>
                    <td>
                      <div>₹{item.price.toFixed(2)}</div>
                      {item.discPct > 0 && <div style={{ fontSize: 11, color: '#2e7d32' }}>-₹{(item.price * item.discPct / 100).toFixed(2)}</div>}
                    </td>
                    <td>
                      <div className="qty-ctrl">
                        <button className="qty-btn" onClick={() => changeQty(item.productId, -1)}>−</button>
                        <span className="qty-val">{item.qty}</span>
                        <button className="qty-btn" onClick={() => changeQty(item.productId, 1)}>+</button>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>₹{item.lineTotal.toFixed(2)}</td>
                    <td><button className="btn-icon" onClick={() => removeItem(item.productId)}>🗑️</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* RIGHT: Billing Panel */}
      <div className="pos-panel">
        {/* Customer */}
        <div className="panel-section">
          <div className="panel-title">👤 Customer</div>
          <div className="flex gap-8">
            <input className="form-control" placeholder="Phone number"
              value={customerPhone} onChange={e => setCustomerPhone(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && lookupCustomer()} />
            <button className="btn btn-outline btn-sm" onClick={lookupCustomer}>Find</button>
          </div>
          {customer && (
            <div className="customer-chip">
              <span>👤 {customer.name || customerPhone}</span>
              <span className="badge badge-gold">{customer.loyaltyPoints || 0} pts</span>
              {customer.tier && <span className={`badge badge-${customer.tier?.toLowerCase()}`}>{customer.tier}</span>}
            </div>
          )}
        </div>

        {/* Coupon */}
        <div className="panel-section">
          <div className="panel-title">🎟️ Coupon</div>
          <div className="flex gap-8">
            <input className="form-control" placeholder="Enter coupon code"
              value={couponCode} onChange={e => setCouponCode(e.target.value.toUpperCase())} />
            <button className="btn btn-outline btn-sm" onClick={validateCoupon}>Apply</button>
          </div>
          {couponInfo && <div className="coupon-info">✅ {couponInfo.description} — Save ₹{couponDiscount.toFixed(2)}</div>}
        </div>

        {/* Loyalty Points */}
        {customer?.loyaltyPoints > 0 && (
          <div className="panel-section">
            <div className="panel-title">⭐ Loyalty Points ({customer.loyaltyPoints} available)</div>
            <input type="range" min={0} max={Math.min(customer.loyaltyPoints, 2000)}
              value={loyaltyRedeem} onChange={e => setLoyaltyRedeem(parseInt(e.target.value))}
              style={{ width: '100%' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#666' }}>
              <span>Redeem: {loyaltyRedeem} pts</span>
              <span>= ₹{(loyaltyRedeem * 0.5).toFixed(2)} off</span>
            </div>
          </div>
        )}

        {/* Bill Summary */}
        <div className="panel-section bill-summary">
          <div className="summary-row"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
          <div className="summary-row"><span>GST</span><span>₹{gstTotal.toFixed(2)}</span></div>
          {couponDiscount > 0 && <div className="summary-row discount"><span>Coupon ({couponCode})</span><span>-₹{couponDiscount.toFixed(2)}</span></div>}
          {loyaltyDisc > 0 && <div className="summary-row discount"><span>Loyalty Discount</span><span>-₹{loyaltyDisc.toFixed(2)}</span></div>}
          <div className="summary-row total"><span>TOTAL</span><span>₹{grandTotal.toFixed(2)}</span></div>
          {customer && <div className="summary-row earn"><span>Points to earn</span><span>+{Math.floor(grandTotal / 100)} pts</span></div>}
        </div>

        {/* Payment Method */}
        <div className="panel-section">
          <div className="panel-title">💳 Payment</div>
          <div className="pay-methods">
            {['CASH', 'CARD', 'UPI', 'WALLET'].map(m => (
              <button key={m} className={`pay-method-btn ${payMethod === m ? 'active' : ''}`}
                onClick={() => setPayMethod(m)}>
                {m === 'CASH' ? '💵' : m === 'CARD' ? '💳' : m === 'UPI' ? '📱' : '👜'} {m}
              </button>
            ))}
          </div>
          {payMethod === 'CASH' && (
            <div className="form-group" style={{ marginTop: 12 }}>
              <input className="form-control" type="number" placeholder="Amount received"
                value={amountPaid} onChange={e => setAmountPaid(e.target.value)} />
              {change > 0 && <div className="change-badge">💰 Change: ₹{change.toFixed(2)}</div>}
            </div>
          )}
          {payMethod === 'UPI' && (
            <input className="form-control" style={{ marginTop: 12 }} placeholder="UPI Transaction ID"
              value={upiTxn} onChange={e => setUpiTxn(e.target.value)} />
          )}
        </div>

        {/* Checkout Button */}
        <button className="btn btn-success btn-lg checkout-btn"
          onClick={handleCheckout} disabled={loading || cart.length === 0}>
          {loading ? '⏳ Processing...' : `✅ Charge ₹${grandTotal.toFixed(2)}`}
        </button>
      </div>

      {/* Print Bill Modal */}
      {showPrint && completedBill && (
        <PrintBill bill={completedBill} onClose={() => { setShowPrint(false); setCompletedBill(null); }} />
      )}
    </div>
  );
}
