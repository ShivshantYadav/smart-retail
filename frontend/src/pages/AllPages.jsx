// ============================================================
// All Pages — Inventory, Suppliers, Reports, Settings, StoreManagement
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import { inventoryAPI, productAPI, supplierAPI, analyticsAPI, authAPI, storeAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// ---- Helper: get storeId safely ----
function useStoreId() {
  const { user } = useAuth();
  // For SUPER_ADMIN with no store, we'll handle per-page
  return user?.storeId || null;
}

// ============================================================
// INVENTORY PAGE
// ============================================================
export function Inventory() {
  const { user } = useAuth();
  const storeId = user?.storeId || null;
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdjust, setShowAdjust] = useState(false);
  const [form, setForm] = useState({ productId: '', quantity: '', type: 'ADJUSTMENT', notes: '' });

  const load = useCallback(async () => {
    if (!storeId) { setLoading(false); return; }
    setLoading(true);
    try {
      const [t, p] = await Promise.allSettled([
        inventoryAPI.getAll(storeId),
        productAPI.getAll(storeId)
      ]);
      if (t.status === 'fulfilled') setTransactions(t.value.data.content || t.value.data || []);
      if (p.status === 'fulfilled') setProducts(p.value.data.content || p.value.data || []);
    } catch(e) { console.error('Inventory load:', e); }
    finally { setLoading(false); }
  }, [storeId]);

  useEffect(() => { load(); }, [load]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      const res = await inventoryAPI.adjust({ ...form, storeId, quantity: parseInt(form.quantity) });
      toast.success(`Stock adjusted. New qty: ${res.data.newQuantity}`);
      setShowAdjust(false);
      setForm({ productId: '', quantity: '', type: 'ADJUSTMENT', notes: '' });
      load();
    } catch(e) { console.error(e); }
  };

  const typeColor = { IN: 'badge-success', OUT: 'badge-danger', ADJUSTMENT: 'badge-info', RETURN: 'badge-purple', DAMAGE: 'badge-warning' };

  if (!storeId) return (
    <div className="empty-state" style={{paddingTop:80}}>
      <div className="empty-state-icon">🏪</div>
      <div className="empty-state-text">No store assigned to your account</div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">🏪 Inventory</div>
          <div className="page-subtitle">Stock movements and adjustments</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdjust(true)}>+ Adjust Stock</button>
      </div>

      <div className="card">
        {loading ? <div className="loading"><div className="spinner"/></div> : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Product</th><th>Type</th><th>Qty</th><th>Before</th><th>After</th><th>Reference</th><th>Notes</th><th>Date</th></tr></thead>
              <tbody>
                {transactions.map(t => (
                  <tr key={t.id}>
                    <td style={{fontWeight:600}}>{t.product?.name || '-'}</td>
                    <td><span className={`badge ${typeColor[t.type]||'badge-info'}`}>{t.type}</span></td>
                    <td style={{fontWeight:700,color:['IN','RETURN'].includes(t.type)?'#2e7d32':'#c62828'}}>
                      {['IN','RETURN'].includes(t.type)?'+':'-'}{Math.abs(t.quantity)}
                    </td>
                    <td>{t.beforeQty}</td>
                    <td style={{fontWeight:600}}>{t.afterQty}</td>
                    <td><span className="badge badge-primary">{t.referenceType}</span></td>
                    <td style={{fontSize:12,color:'#666'}}>{t.notes||'-'}</td>
                    <td style={{fontSize:12,color:'#666'}}>{t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : '-'}</td>
                  </tr>
                ))}
                {transactions.length === 0 && <tr><td colSpan={8} style={{textAlign:'center',padding:40,color:'#9e9e9e'}}>No transactions yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdjust && (
        <div className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-header">
              <span className="modal-title">📦 Adjust Stock</span>
              <button className="btn-icon" onClick={() => setShowAdjust(false)}>✕</button>
            </div>
            <form onSubmit={handleAdjust}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Product *</label>
                  <select className="form-control" value={form.productId} onChange={e => setForm(f=>({...f,productId:e.target.value}))} required>
                    <option value="">Select Product</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {p.stockQuantity})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-control" value={form.type} onChange={e => setForm(f=>({...f,type:e.target.value}))}>
                    <option value="ADJUSTMENT">Adjustment</option>
                    <option value="IN">Stock In</option>
                    <option value="DAMAGE">Damage</option>
                    <option value="RETURN">Return</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity (negative to reduce)</label>
                  <input className="form-control" type="number" value={form.quantity} onChange={e => setForm(f=>({...f,quantity:e.target.value}))} required placeholder="e.g. 50 or -10"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm(f=>({...f,notes:e.target.value}))} placeholder="Reason"/>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowAdjust(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Adjustment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// SUPPLIERS PAGE
// ============================================================
export function Suppliers() {
  const { user } = useAuth();
  const storeId = user?.storeId || null;
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name:'',contactPerson:'',phone:'',email:'',gstin:'',address:'',city:'',state:'',category:'',paymentTerms:'NET30' });

  const load = useCallback(async () => {
    if (!storeId) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await supplierAPI.getAll(storeId);
      setSuppliers(res.data || []);
    } catch(e) { console.error('Suppliers load:', e); }
    finally { setLoading(false); }
  }, [storeId]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await supplierAPI.create({ ...form, storeId });
      toast.success('Supplier added!');
      setShowModal(false);
      setForm({ name:'',contactPerson:'',phone:'',email:'',gstin:'',address:'',city:'',state:'',category:'',paymentTerms:'NET30' });
      load();
    } catch(e) { console.error(e); }
  };

  if (!storeId) return (
    <div className="empty-state" style={{paddingTop:80}}>
      <div className="empty-state-icon">🚚</div>
      <div className="empty-state-text">No store assigned to your account</div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">🚚 Suppliers</div>
          <div className="page-subtitle">{suppliers.length} suppliers registered</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Supplier</button>
      </div>

      <div className="card">
        {loading ? <div className="loading"><div className="spinner"/></div> : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>GSTIN</th><th>Category</th><th>Terms</th><th>Status</th></tr></thead>
              <tbody>
                {suppliers.map(s => (
                  <tr key={s.id}>
                    <td style={{fontWeight:700}}>{s.name}</td>
                    <td>{s.contactPerson||'-'}</td>
                    <td>{s.phone}</td>
                    <td style={{fontSize:12}}>{s.email}</td>
                    <td style={{fontFamily:'monospace',fontSize:12}}>{s.gstin||'-'}</td>
                    <td><span className="badge badge-info">{s.category||'-'}</span></td>
                    <td>{s.paymentTerms}</td>
                    <td><span className={`badge ${s.status==='ACTIVE'?'badge-success':'badge-danger'}`}>{s.status}</span></td>
                  </tr>
                ))}
                {suppliers.length === 0 && <tr><td colSpan={8} style={{textAlign:'center',padding:40,color:'#9e9e9e'}}>No suppliers yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <span className="modal-title">+ Add Supplier</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="grid grid-2">
                  {[['name','Company Name *',true],['contactPerson','Contact Person',false],['phone','Phone',false],['email','Email',false],['gstin','GSTIN',false],['city','City',false],['category','Category',false]].map(([k,label,req]) => (
                    <div key={k} className="form-group">
                      <label className="form-label">{label}</label>
                      <input className="form-control" value={form[k]} onChange={e => setForm(f=>({...f,[k]:e.target.value}))} required={req}/>
                    </div>
                  ))}
                  <div className="form-group">
                    <label className="form-label">Payment Terms</label>
                    <select className="form-control" value={form.paymentTerms} onChange={e => setForm(f=>({...f,paymentTerms:e.target.value}))}>
                      {['NET7','NET15','NET21','NET30','NET45','NET60','IMMEDIATE'].map(o=><option key={o}>{o}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{gridColumn:'1/-1'}}>
                    <label className="form-label">Address</label>
                    <textarea className="form-control" rows={2} value={form.address} onChange={e => setForm(f=>({...f,address:e.target.value}))}/>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// REPORTS PAGE
// ============================================================
export function Reports() {
  const { user } = useAuth();
  const storeId = user?.storeId || null;
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!storeId) { setLoading(false); return; }
    setLoading(true);
    Promise.allSettled([
      analyticsAPI.summary(storeId, days),
      analyticsAPI.salesTrend(storeId, days)
    ]).then(([s, t]) => {
      if (s.status === 'fulfilled') setSummary(s.value.data);
      if (t.status === 'fulfilled') setTrend(t.value.data || []);
    }).finally(() => setLoading(false));
  }, [storeId, days]);

  const fmt = n => `₹${parseFloat(n||0).toLocaleString('en-IN',{minimumFractionDigits:2})}`;

  if (!storeId) return (
    <div className="empty-state" style={{paddingTop:80}}>
      <div className="empty-state-icon">📈</div>
      <div className="empty-state-text">No store assigned to your account</div>
      <div className="empty-state-sub">Please contact Super Admin to assign a store.</div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">📈 Reports & Analytics</div>
          <div className="page-subtitle">Performance overview</div>
        </div>
        <div style={{display:'flex',gap:8}}>
          {[7,14,30,90].map(d=>(
            <button key={d} className={`btn btn-sm ${days===d?'btn-primary':'btn-outline'}`} onClick={()=>setDays(d)}>{d}D</button>
          ))}
        </div>
      </div>

      {loading ? <div className="loading"><div className="spinner"/></div> : (
        <>
          <div className="grid grid-3" style={{marginBottom:24}}>
            <div className="stat-card" style={{borderTop:'4px solid #1a237e'}}>
              <div className="stat-label">Total Revenue</div>
              <div className="stat-value">{fmt(summary?.totalRevenue)}</div>
              <div className="stat-sub">Last {days} days</div>
            </div>
            <div className="stat-card" style={{borderTop:'4px solid #2e7d32'}}>
              <div className="stat-label">Total Bills</div>
              <div className="stat-value">{summary?.totalBills||0}</div>
              <div className="stat-sub">Paid transactions</div>
            </div>
            <div className="stat-card" style={{borderTop:'4px solid #f57c00'}}>
              <div className="stat-label">Avg Bill Value</div>
              <div className="stat-value">{fmt(summary?.avgBillValue)}</div>
              <div className="stat-sub">Per transaction</div>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="card">
              <div className="card-title" style={{marginBottom:16}}>📅 Daily Revenue</div>
              <div className="table-container">
                <table className="table">
                  <thead><tr><th>Date</th><th>Bills</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {trend.slice(-14).map((t,i)=>(
                      <tr key={i}>
                        <td>{new Date(t.date).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</td>
                        <td>{t.bills}</td>
                        <td style={{fontWeight:600,color:'#1a237e'}}>{fmt(t.revenue)}</td>
                      </tr>
                    ))}
                    {trend.length===0 && <tr><td colSpan={3} style={{textAlign:'center',color:'#9e9e9e',padding:20}}>No data yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <div className="card-title" style={{marginBottom:16}}>🏆 Top Products</div>
              <div className="table-container">
                <table className="table">
                  <thead><tr><th>#</th><th>Product</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {(summary?.topProducts||[]).slice(0,10).map((p,i)=>(
                      <tr key={i}>
                        <td style={{fontWeight:700,color:'#9e9e9e'}}>#{i+1}</td>
                        <td style={{fontWeight:600,fontSize:13}}>{p[1]}</td>
                        <td>{p[2]}</td>
                        <td style={{fontWeight:600,color:'#2e7d32'}}>{fmt(p[3])}</td>
                      </tr>
                    ))}
                    {(!summary?.topProducts||summary.topProducts.length===0) && <tr><td colSpan={4} style={{textAlign:'center',color:'#9e9e9e',padding:20}}>No sales data yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================
// SETTINGS PAGE
// ============================================================
export function Settings() {
  const { user } = useAuth();
  const [form, setForm] = useState({ newPassword:'', confirmPassword:'' });
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (form.newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await authAPI.sendOtp({ email: user.email, purpose: 'RESET_PASSWORD' });
      setOtpSent(true);
      toast.success('OTP sent to your email');
    } catch(e) { toast.error('Could not send OTP'); }
    finally { setLoading(false); }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.resetPassword({ email: user.email, otp, newPassword: form.newPassword });
      toast.success('Password changed successfully!');
      setOtpSent(false); setOtp('');
      setForm({ newPassword:'', confirmPassword:'' });
    } catch(e) { toast.error('Invalid OTP or reset failed'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">⚙️ Settings</div>
      </div>

      <div className="grid grid-2">
        {/* Profile Card */}
        <div className="card">
          <div className="card-title" style={{marginBottom:16}}>👤 My Profile</div>
          <div style={{display:'flex',gap:16,marginBottom:20,padding:16,background:'#f5f6ff',borderRadius:10}}>
            <div style={{width:56,height:56,borderRadius:'50%',background:'#1a237e',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,fontWeight:800,flexShrink:0}}>
              {user?.name?.charAt(0)||'U'}
            </div>
            <div>
              <div style={{fontWeight:700,fontSize:16}}>{user?.name}</div>
              <div style={{color:'#9e9e9e',fontSize:13}}>{user?.email}</div>
              <span className="badge badge-primary" style={{marginTop:6}}>{user?.role?.replace(/_/g,' ')}</span>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Store</label>
            <input className="form-control" value={user?.storeName||'All Stores (Super Admin)'} readOnly/>
          </div>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="form-control" value={user?.username||''} readOnly/>
          </div>
        </div>

        {/* Change Password */}
        <div className="card">
          <div className="card-title" style={{marginBottom:16}}>🔐 Change Password</div>
          {!otpSent ? (
            <form onSubmit={handleSendOtp}>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input className="form-control" type="password" value={form.newPassword} onChange={e=>setForm(f=>({...f,newPassword:e.target.value}))} required minLength={6}/>
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input className="form-control" type="password" value={form.confirmPassword} onChange={e=>setForm(f=>({...f,confirmPassword:e.target.value}))} required/>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send OTP & Change Password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmReset}>
              <div style={{background:'#e8f5e9',padding:12,borderRadius:8,marginBottom:16,fontSize:13,color:'#2e7d32'}}>
                OTP sent to {user?.email}
              </div>
              <div className="form-group">
                <label className="form-label">Enter OTP</label>
                <input className="form-control" style={{fontSize:22,letterSpacing:10,textAlign:'center'}} maxLength={6} value={otp} onChange={e=>setOtp(e.target.value)} required/>
              </div>
              <div style={{display:'flex',gap:10}}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Changing...' : 'Confirm Change'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setOtpSent(false)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Credentials Reference */}
      <div className="card" style={{marginTop:20}}>
        <div className="card-title" style={{marginBottom:16}}>📋 All Store Credentials</div>
        <div style={{background:'#f5f5f5',borderRadius:8,padding:16,fontFamily:'monospace',fontSize:13,lineHeight:2}}>
          <div style={{marginBottom:12}}>
            <strong>Default Password:</strong>{' '}
            <span style={{background:'#fff3cd',padding:'2px 8px',borderRadius:4}}>SmartRetail@2024</span>
          </div>
          {[
            {store:'MUM-001 (Andheri West)', admin:'admin.andheri',    mgr:'manager.andheri',    c1:'cashier1.andheri',    c2:'cashier2.andheri'},
            {store:'MUM-002 (Bandra East)',  admin:'admin.bandra',     mgr:'manager.bandra',     c1:'cashier1.bandra',     c2:'cashier2.bandra'},
            {store:'PUN-001 (Pune Kothrud)', admin:'admin.kothrud',    mgr:'manager.kothrud',    c1:'cashier1.kothrud',    c2:'cashier2.kothrud'},
          ].map(s=>(
            <div key={s.store} style={{borderBottom:'1px solid #e0e0e0',paddingBottom:8,marginBottom:8}}>
              <div style={{fontWeight:700,color:'#1a237e',marginBottom:4}}>{s.store}</div>
              <div>Admin: {s.admin} · Manager: {s.mgr} · {s.c1} · {s.c2}</div>
            </div>
          ))}
          <div style={{marginTop:8}}>
            <strong>Super Admin:</strong> superadmin / SmartRetail@2024
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// STORE MANAGEMENT PAGE (Super Admin only)
// ============================================================
export function StoreManagement() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showUsers, setShowUsers] = useState(null);
  const [storeUsers, setStoreUsers] = useState([]);
  const [createdUsers, setCreatedUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name:'', code:'', gstNumber:'', address:'', city:'',
    state:'Maharashtra', pincode:'', phone:'', email:'', plan:'PROFESSIONAL'
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await storeAPI.getAll();
      setStores(res.data || []);
    } catch(e) { console.error('Stores load:', e); toast.error('Could not load stores'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.code) { toast.error('Store name and code are required'); return; }
    setSaving(true);
    try {
      const res = await storeAPI.create(form);
      toast.success(`Store created! ${res.data.users?.length || 4} accounts auto-generated.`);
      setCreatedUsers(res.data.users || []);
      setShowModal(false);
      setForm({ name:'', code:'', gstNumber:'', address:'', city:'', state:'Maharashtra', pincode:'', phone:'', email:'', plan:'PROFESSIONAL' });
      load();
    } catch(e) {
      const msg = e.response?.data?.error || 'Could not create store';
      toast.error(msg);
    } finally { setSaving(false); }
  };

  const viewUsers = async (store) => {
    setShowUsers(store);
    setStoreUsers([]);
    try {
      const res = await storeAPI.getUsers(store.id);
      setStoreUsers(res.data || []);
    } catch(e) { console.error(e); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">🏬 Store Management</div>
          <div className="page-subtitle">{stores.length} stores registered</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Store</button>
      </div>

      {/* Created users notification */}
      {createdUsers.length > 0 && (
        <div style={{background:'#e8f5e9',border:'1px solid #a5d6a7',borderRadius:10,padding:16,marginBottom:20}}>
          <div style={{fontWeight:700,color:'#2e7d32',marginBottom:8}}>
            ✅ Store created! Auto-generated accounts (welcome emails sent):
          </div>
          <div className="table-container">
            <table className="table" style={{background:'white'}}>
              <thead><tr><th>Role</th><th>Username</th><th>Email</th><th>Password</th></tr></thead>
              <tbody>
                {createdUsers.map((u,i) => (
                  <tr key={i}>
                    <td><span className="badge badge-primary">{u.role}</span></td>
                    <td style={{fontFamily:'monospace'}}>{u.username}</td>
                    <td>{u.email}</td>
                    <td><span style={{background:'#fff3cd',padding:'2px 8px',borderRadius:4,fontFamily:'monospace'}}>{u.password}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn btn-sm btn-outline" style={{marginTop:10}} onClick={() => setCreatedUsers([])}>Dismiss</button>
        </div>
      )}

      {/* Stores Grid */}
      {loading ? <div className="loading"><div className="spinner"/></div> : (
        <div className="grid grid-2">
          {stores.map(s => (
            <div key={s.id} className="card">
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                <div>
                  <div style={{fontWeight:700,fontSize:16}}>{s.name}</div>
                  <div style={{fontSize:12,color:'#9e9e9e',fontFamily:'monospace'}}>{s.code}</div>
                </div>
                <div style={{display:'flex',gap:6,flexDirection:'column',alignItems:'flex-end'}}>
                  <span className={`badge ${s.status==='ACTIVE'?'badge-success':'badge-danger'}`}>{s.status}</span>
                  <span className="badge badge-primary">{s.plan}</span>
                </div>
              </div>
              <div style={{fontSize:13,color:'#666',lineHeight:1.8}}>
                {s.address && <div>📍 {s.address}{s.city?', '+s.city:''}</div>}
                {s.phone && <div>📞 {s.phone}</div>}
                {s.email && <div>📧 {s.email}</div>}
                {s.gstNumber && <div>GST: {s.gstNumber}</div>}
              </div>
              <div style={{marginTop:14,display:'flex',gap:8}}>
                <button className="btn btn-sm btn-outline" onClick={() => viewUsers(s)}>👥 View Users</button>
              </div>
            </div>
          ))}
          {stores.length === 0 && (
            <div className="empty-state" style={{gridColumn:'1/-1'}}>
              <div className="empty-state-icon">🏬</div>
              <div className="empty-state-text">No stores yet</div>
              <button className="btn btn-primary" style={{marginTop:16}} onClick={() => setShowModal(true)}>Create First Store</button>
            </div>
          )}
        </div>
      )}

      {/* Users Modal */}
      {showUsers && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <span className="modal-title">👥 Users — {showUsers.name}</span>
              <button className="btn-icon" onClick={() => setShowUsers(null)}>✕</button>
            </div>
            <div className="modal-body">
              {storeUsers.length === 0
                ? <div className="empty-state"><div className="empty-state-icon">👥</div><div className="empty-state-text">No users found</div></div>
                : <table className="table">
                    <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
                    <tbody>
                      {storeUsers.map(u => (
                        <tr key={u.id}>
                          <td style={{fontWeight:600}}>{u.name}</td>
                          <td style={{fontFamily:'monospace'}}>{u.username}</td>
                          <td style={{fontSize:12}}>{u.email}</td>
                          <td><span className="badge badge-primary">{u.role?.replace(/_/g,' ')}</span></td>
                          <td><span className={`badge ${u.active?'badge-success':'badge-danger'}`}>{u.active?'Active':'Inactive'}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              }
            </div>
          </div>
        </div>
      )}

      {/* Create Store Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg">
            <div className="modal-header">
              <span className="modal-title">🏬 Create New Store</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div style={{background:'#e8f5e9',padding:12,borderRadius:8,marginBottom:16,fontSize:13,color:'#2e7d32'}}>
                  ✅ Creating a store auto-generates 4 accounts (Admin, Manager, 2 Cashiers) and sends welcome emails.
                </div>
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">Store Name *</label>
                    <input className="form-control" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} required placeholder="e.g. SmartMart - Dadar"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Store Code * (unique, e.g. MUM-003)</label>
                    <input className="form-control" value={form.code} onChange={e=>setForm(f=>({...f,code:e.target.value.toUpperCase()}))} required placeholder="MUM-003"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Store Email *</label>
                    <input className="form-control" type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="store@example.com"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-control" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="02212345678"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">GST Number</label>
                    <input className="form-control" value={form.gstNumber} onChange={e=>setForm(f=>({...f,gstNumber:e.target.value}))}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-control" value={form.city} onChange={e=>setForm(f=>({...f,city:e.target.value}))} placeholder="Mumbai"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-control" value={form.state} onChange={e=>setForm(f=>({...f,state:e.target.value}))}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input className="form-control" value={form.pincode} onChange={e=>setForm(f=>({...f,pincode:e.target.value}))}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Plan</label>
                    <select className="form-control" value={form.plan} onChange={e=>setForm(f=>({...f,plan:e.target.value}))}>
                      <option>STARTER</option>
                      <option>PROFESSIONAL</option>
                      <option>ENTERPRISE</option>
                    </select>
                  </div>
                  <div className="form-group" style={{gridColumn:'1/-1'}}>
                    <label className="form-label">Address</label>
                    <textarea className="form-control" rows={2} value={form.address} onChange={e=>setForm(f=>({...f,address:e.target.value}))}/>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Creating...' : '🏬 Create Store + Auto-generate Users'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
