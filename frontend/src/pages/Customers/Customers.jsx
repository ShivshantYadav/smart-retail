import React, { useState, useEffect, useCallback } from 'react';
import { customerAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const TIERS = { BRONZE: { color: '#cd7f32', bg: '#fff8f0' }, SILVER: { color: '#757575', bg: '#f5f5f5' }, GOLD: { color: '#f57f17', bg: '#fff8e1' }, PLATINUM: { color: '#3f51b5', bg: '#e8eaf6' } };

export default function Customers() {
  const { user } = useAuth();
  const storeId = user?.storeId || 1;
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showBills, setShowBills] = useState(null);
  const [customerBills, setCustomerBills] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', email: '', city: '', gender: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, s] = await Promise.all([customerAPI.getAll(storeId, { q: search || undefined }), customerAPI.getStats(storeId)]);
      setCustomers(c.data.content || c.data);
      setStats(s.data);
    } finally { setLoading(false); }
  }, [storeId, search]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await customerAPI.save({ ...form, storeId });
      toast.success('Customer saved!');
      setShowModal(false);
      setForm({ name: '', phone: '', email: '', city: '', gender: '' });
      load();
    } catch {}
  };

  const viewBills = async (c) => {
    setShowBills(c);
    try {
      const res = await customerAPI.getBills(c.id);
      setCustomerBills(res.data);
    } catch {}
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">👥 Customers</div>
          <div className="page-subtitle">{customers.length} customers registered</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Customer</button>
      </div>

      {/* Tier Stats */}
      {stats && (
        <div className="grid grid-4" style={{ marginBottom: 20 }}>
          {Object.entries(TIERS).map(([tier, style]) => (
            <div key={tier} className="stat-card" style={{ borderLeft: `4px solid ${style.color}`, background: style.bg }}>
              <div className="stat-value" style={{ color: style.color }}>{stats[tier.toLowerCase()] || 0}</div>
              <div className="stat-label">{tier} Members</div>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <input className="form-control" placeholder="🔍 Search by name or phone..."
          value={search} onChange={e => setSearch(e.target.value)} style={{ width: 320 }} />
      </div>

      {/* Table */}
      <div className="card">
        {loading ? <div className="loading"><div className="spinner" /></div> : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Phone</th><th>Email</th><th>City</th><th>Tier</th><th>Points</th><th>Total Purchases</th><th>Visits</th><th>Last Visit</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {customers.map(c => {
                  const tier = TIERS[c.tier] || TIERS.BRONZE;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 34, height: 34, borderRadius: '50%', background: tier.color, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                            {(c.name || c.phone)?.charAt(0)?.toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 600 }}>{c.name || '-'}</span>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace' }}>{c.phone}</td>
                      <td style={{ fontSize: 12, color: '#666' }}>{c.email || '-'}</td>
                      <td>{c.city || '-'}</td>
                      <td>
                        <span style={{ padding: '3px 10px', borderRadius: 100, background: tier.bg, color: tier.color, fontWeight: 700, fontSize: 11 }}>
                          {c.tier}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#f57c00' }}>⭐ {c.loyaltyPoints}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>₹{parseFloat(c.totalPurchases || 0).toLocaleString('en-IN')}</td>
                      <td>{c.totalVisits || 0}</td>
                      <td style={{ fontSize: 12, color: '#666' }}>{c.lastVisit || '-'}</td>
                      <td>
                        <button className="btn btn-sm btn-outline" onClick={() => viewBills(c)}>🧾 Bills</button>
                      </td>
                    </tr>
                  );
                })}
                {customers.length === 0 && (
                  <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: '#9e9e9e' }}>No customers found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Customer Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-header">
              <span className="modal-title">+ Add Customer</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phone Number *</label>
                  <input className="form-control" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required placeholder="10-digit mobile number" />
                </div>
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Customer name" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-control" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-control" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-control" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
                    <option value="">Select</option>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Bills Modal */}
      {showBills && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <span className="modal-title">🧾 Bills — {showBills.name || showBills.phone}</span>
              <button className="btn-icon" onClick={() => setShowBills(null)}>✕</button>
            </div>
            <div className="modal-body">
              {customerBills.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">🧾</div><div className="empty-state-text">No bills yet</div></div>
              ) : (
                <table className="table">
                  <thead><tr><th>Invoice</th><th>Date</th><th>Items</th><th>Total</th><th>Payment</th><th>Points</th></tr></thead>
                  <tbody>
                    {customerBills.map(b => (
                      <tr key={b.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#1a237e' }}>{b.invoiceNumber}</td>
                        <td>{new Date(b.createdAt).toLocaleDateString('en-IN')}</td>
                        <td>{b.items?.length || 0}</td>
                        <td style={{ fontWeight: 700 }}>₹{parseFloat(b.grandTotal).toFixed(2)}</td>
                        <td>{b.paymentMethod}</td>
                        <td>+{b.loyaltyPointsEarned || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
