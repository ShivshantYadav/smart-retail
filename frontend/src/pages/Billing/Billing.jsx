import React, { useState, useEffect, useCallback } from 'react';
import { billingAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PrintBill from '../../components/PrintBill/PrintBill';
import toast from 'react-hot-toast';

export default function Billing() {
  const { user } = useAuth();
  const storeId = user?.storeId || 1;
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selected, setSelected] = useState(null);
  const [showBill, setShowBill] = useState(false);
  const [searchInvoice, setSearchInvoice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await billingAPI.getAll(storeId, { page, size: 20 });
      const data = res.data;
      setBills(data.content || data);
      setTotalPages(data.totalPages || 1);
    } finally { setLoading(false); }
  }, [storeId, page]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = async () => {
    if (!searchInvoice.trim()) return load();
    try {
      const res = await billingAPI.getByInvoice(searchInvoice.trim());
      setBills([res.data]);
    } catch { toast.error('Invoice not found'); }
  };

  const viewBill = async (bill) => {
    try {
      const res = await billingAPI.get(bill.id);
      setSelected(res.data);
      setShowBill(true);
    } catch { toast.error('Could not load bill details'); }
  };

  const sendWhatsApp = async (billId) => {
    try {
      await billingAPI.sendReceipt(billId, { whatsapp: true, email: false });
      toast.success('Sent via WhatsApp!');
    } catch {}
  };

  const statusColor = (s) => ({ PAID: 'badge-success', PENDING: 'badge-warning', CANCELLED: 'badge-danger', REFUNDED: 'badge-info' }[s] || 'badge-info');
  const payIcon = (m) => ({ CASH: '💵', CARD: '💳', UPI: '📱', WALLET: '👜', SPLIT: '🔀' }[m] || '💰');

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">🧾 Bills History</div>
          <div className="page-subtitle">All transactions for this store</div>
        </div>
        <a href="/pos" className="btn btn-primary">+ New Bill</a>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <input className="form-control" placeholder="🔍 Search by invoice number..."
            value={searchInvoice} onChange={e => setSearchInvoice(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            style={{ width: 320 }} />
          <button className="btn btn-outline btn-sm" onClick={handleSearch}>Search</button>
          <button className="btn btn-outline btn-sm" onClick={() => { setSearchInvoice(''); load(); }}>Clear</button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? <div className="loading"><div className="spinner" /></div> : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Date & Time</th>
                  <th>Customer</th>
                  <th>Cashier</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.map(b => (
                  <tr key={b.id}>
                    <td><span style={{ fontWeight: 700, color: '#1a237e', fontFamily: 'monospace' }}>{b.invoiceNumber}</span></td>
                    <td>
                      <div>{new Date(b.createdAt).toLocaleDateString('en-IN')}</div>
                      <div style={{ fontSize: 11, color: '#9e9e9e' }}>{new Date(b.createdAt).toLocaleTimeString('en-IN')}</div>
                    </td>
                    <td>
                      {b.customer ? (
                        <div>
                          <div style={{ fontWeight: 500 }}>{b.customer.name || '-'}</div>
                          <div style={{ fontSize: 11, color: '#9e9e9e' }}>{b.customer.phone}</div>
                        </div>
                      ) : <span style={{ color: '#bdbdbd' }}>Walk-in</span>}
                    </td>
                    <td style={{ fontSize: 13 }}>{b.cashier?.name || '-'}</td>
                    <td>
                      <span className="badge badge-primary">{b.items?.length || 0} items</span>
                    </td>
                    <td>
                      <span>{payIcon(b.paymentMethod)} {b.paymentMethod}</span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, fontSize: 15, color: '#1a237e' }}>
                        ₹{parseFloat(b.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td><span className={`badge ${statusColor(b.status)}`}>{b.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-outline" onClick={() => viewBill(b)}>🧾 View</button>
                        {b.customer?.phone && (
                          <button className="btn btn-sm btn-success" onClick={() => sendWhatsApp(b.id)} title="Send WhatsApp">📱</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {bills.length === 0 && (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: '#9e9e9e' }}>No bills found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px 0', borderTop: '1px solid #eee' }}>
            <button className="btn btn-sm btn-outline" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span style={{ padding: '6px 14px', fontSize: 14 }}>Page {page + 1} of {totalPages}</span>
            <button className="btn btn-sm btn-outline" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}
      </div>

      {showBill && selected && (
        <PrintBill bill={selected} onClose={() => { setShowBill(false); setSelected(null); }} />
      )}
    </div>
  );
}
