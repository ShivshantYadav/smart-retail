import React, { useState, useEffect, useCallback } from 'react';
import { productAPI, supplierAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import './Products.css';

const CATEGORIES = ['Detergents','Personal Care','Dairy','Beverages','Snacks','Biscuits',
  'Noodles','Chocolates','Staples','Healthcare','Hair Care','Home Care','Bakery',
  'Tobacco','Fruits & Vegetables','Frozen','Electronics','Stationery','Other'];
const UNITS = ['PCS','KG','G','LTR','ML','PACK','DOZEN','BOX','PAIR'];
const GST_RATES = [0,5,12,18,28];

function defaultForm() {
  return { name:'',brand:'',category:'',sku:'',barcode:'',description:'',
    unit:'PCS',purchasePrice:'',sellingPrice:'',mrp:'',gstPercentage:'18',
    hsnCode:'',stockQuantity:'0',reorderLevel:'20',reorderQuantity:'50',
    discountPercentage:'0',supplierId:'' };
}

export default function Products() {
  const { user } = useAuth();
  const storeId = user?.storeId || null;
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [qrModal, setQrModal] = useState(null);
  const [form, setForm] = useState(defaultForm());
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    if (!storeId) { setLoading(false); return; }
    setLoading(true);
    try {
      const [p, s] = await Promise.allSettled([
        productAPI.getAll(storeId, { q: search || undefined, page, size: 50 }),
        supplierAPI.getAll(storeId)
      ]);
      if (p.status === 'fulfilled') {
        const data = p.value.data;
        const items = Array.isArray(data) ? data : (data.content || []);
        setProducts(items);
        setTotalPages(data.totalPages || 1);
      }
      if (s.status === 'fulfilled') {
        const sdata = s.value.data;
        setSuppliers(Array.isArray(sdata) ? sdata : (sdata.content || []));
      }
    } catch(e) { console.error(e); setProducts([]); }
    finally { setLoading(false); }
  }, [storeId, search, page]);

  useEffect(() => { load(); }, [load]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const openNew = () => { setEditing(null); setForm(defaultForm()); setShowModal(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name:p.name||'',brand:p.brand||'',category:p.category||'',sku:p.sku||'',
      barcode:p.barcode||'',description:p.description||'',unit:p.unit||'PCS',
      purchasePrice:p.purchasePrice||'',sellingPrice:p.sellingPrice||'',mrp:p.mrp||p.sellingPrice||'',
      gstPercentage:p.gstPercentage||'18',hsnCode:p.hsnCode||'',stockQuantity:p.stockQuantity||0,
      reorderLevel:p.reorderLevel||20,reorderQuantity:p.reorderQuantity||50,
      discountPercentage:p.discountPercentage||0,supplierId:p.supplier?.id||'' });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.sellingPrice) return toast.error('Name and selling price required');
    setSaving(true);
    try {
      if (editing) { await productAPI.update(editing.id, { ...form, storeId }); toast.success('Product updated!'); }
      else { await productAPI.create({ ...form, storeId }); toast.success('Product added! QR generated.'); }
      setShowModal(false); load();
    } catch(e) { console.error(e); } finally { setSaving(false); }
  };

  const handleRegenQR = async (product) => {
    try {
      await productAPI.regenerateQR(product.id);
      toast.success('QR regenerated!');
      load();
      if (qrModal?.id === product.id) {
        const res = await productAPI.get(product.id);
        setQrModal(res.data);
      }
    } catch { toast.error('QR generation failed'); }
  };

  const openQrModal = async (product) => {
    try { const res = await productAPI.get(product.id); setQrModal(res.data); }
    catch { setQrModal(product); }
  };

  const getStockClass = (qty) => {
    if (!qty || qty <= 0) return 'stock-zero';
    if (qty <= 20) return 'stock-low';
    return 'stock-ok';
  };

  const filtered = (products || []).filter(p => !filterCat || p.category === filterCat);

  if (!storeId) return (
    <div className="empty-state" style={{paddingTop:80}}>
      <div className="empty-state-icon">📦</div>
      <div className="empty-state-text">No store assigned</div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">📦 Products</div>
          <div className="page-subtitle">{products.length} products in this store</div>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ Add Product</button>
      </div>

      {/* Stats */}
      <div className="products-stats">
        <div className="pstat"><span className="pstat-num">{products.length}</span><span className="pstat-label">Total</span></div>
        <div className="pstat"><span className="pstat-num" style={{color:'#2e7d32'}}>{products.filter(p=>p.status==='ACTIVE').length}</span><span className="pstat-label">Active</span></div>
        <div className="pstat"><span className="pstat-num" style={{color:'#f57c00'}}>{products.filter(p=>p.stockQuantity>0&&p.stockQuantity<=20).length}</span><span className="pstat-label">Low Stock</span></div>
        <div className="pstat"><span className="pstat-num" style={{color:'#c62828'}}>{products.filter(p=>!p.stockQuantity||p.stockQuantity<=0).length}</span><span className="pstat-label">Out of Stock</span></div>
        <div className="pstat"><span className="pstat-num" style={{color:'#1a237e'}}>{products.filter(p=>p.qrCodeImage).length}</span><span className="pstat-label">QR Ready</span></div>
      </div>

      {/* Filters */}
      <div className="card" style={{marginBottom:20,padding:'14px 20px'}}>
        <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
          <input className="form-control" placeholder="🔍 Search products..." value={search}
            onChange={e=>{setSearch(e.target.value);setPage(0);}} style={{width:300}}/>
          <select className="form-control" value={filterCat} onChange={e=>setFilterCat(e.target.value)} style={{width:200}}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c=><option key={c}>{c}</option>)}
          </select>
          <button className="btn btn-outline btn-sm" onClick={load}>🔄 Refresh</button>
          <span className="badge badge-primary">{filtered.length} items</span>
        </div>
      </div>

      {loading ? <div className="loading"><div className="spinner"/></div> : filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state" style={{padding:60}}>
            <div className="empty-state-icon">📦</div>
            <div className="empty-state-text">No products found</div>
            <button className="btn btn-primary" style={{marginTop:16}} onClick={openNew}>+ Add First Product</button>
          </div>
        </div>
      ) : (
        <div className="card" style={{padding:0}}>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th><th>QR Code</th><th>Product Details</th>
                  <th>Pricing</th><th>Stock</th><th>GST/HSN</th>
                  <th>Supplier</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p,idx)=>(
                  <tr key={p.id}>
                    <td style={{color:'#9e9e9e',fontWeight:600}}>{idx+1}</td>
                    <td>
                      {p.qrCodeImage ? (
                        <img src={p.qrCodeImage} alt="QR" className="qr-thumb" onClick={()=>openQrModal(p)} title="Click to view full QR"/>
                      ) : (
                        <div className="qr-thumb-empty" onClick={()=>handleRegenQR(p)} title="Click to generate QR">
                          <span>🔲</span><span style={{fontSize:9}}>Generate</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{fontWeight:700,fontSize:14}}>{p.name}</div>
                      <div style={{fontSize:12,color:'#9e9e9e',marginTop:2}}>
                        {p.brand&&<span style={{marginRight:8}}>🏷️ {p.brand}</span>}
                        {p.category&&<span>📁 {p.category}</span>}
                      </div>
                      {p.sku&&<div style={{fontSize:11,color:'#bdbdbd',fontFamily:'monospace'}}>SKU: {p.sku}</div>}
                      {p.barcode&&<div style={{fontSize:11,color:'#bdbdbd',fontFamily:'monospace'}}>Barcode: {p.barcode}</div>}
                    </td>
                    <td>
                      <div style={{fontWeight:800,fontSize:16,color:'#1a237e'}}>₹{parseFloat(p.sellingPrice||0).toFixed(2)}</div>
                      {p.mrp&&parseFloat(p.mrp)>parseFloat(p.sellingPrice)&&<div style={{fontSize:12,color:'#bdbdbd',textDecoration:'line-through'}}>MRP ₹{parseFloat(p.mrp).toFixed(2)}</div>}
                      {p.purchasePrice&&<div style={{fontSize:11,color:'#9e9e9e'}}>Cost: ₹{parseFloat(p.purchasePrice).toFixed(2)}</div>}
                      {parseFloat(p.discountPercentage)>0&&<span className="badge badge-success" style={{fontSize:10,marginTop:4}}>{p.discountPercentage}% off</span>}
                    </td>
                    <td>
                      <div className={`stock-badge ${getStockClass(p.stockQuantity)}`}>{p.stockQuantity||0} {p.unit||'PCS'}</div>
                      <div style={{fontSize:11,color:'#9e9e9e',marginTop:4}}>Reorder: {p.reorderLevel||20}</div>
                    </td>
                    <td>
                      <div style={{fontWeight:600}}>{p.gstPercentage||18}%</div>
                      {p.hsnCode&&<div style={{fontSize:11,color:'#9e9e9e'}}>{p.hsnCode}</div>}
                    </td>
                    <td style={{fontSize:12,color:'#666'}}>{p.supplier?.name||<span style={{color:'#bdbdbd'}}>-</span>}</td>
                    <td><span className={`badge ${p.status==='ACTIVE'?'badge-success':'badge-danger'}`}>{p.status}</span></td>
                    <td>
                      <div style={{display:'flex',gap:4}}>
                        <button className="btn btn-sm btn-outline" onClick={()=>openEdit(p)}>✏️</button>
                        <button className="btn btn-sm btn-outline" onClick={()=>openQrModal(p)}>🔲 QR</button>
                        <button className="btn btn-sm btn-outline" onClick={()=>handleRegenQR(p)}>♻️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages>1&&(
            <div style={{display:'flex',justifyContent:'center',gap:8,padding:16,borderTop:'1px solid #eee'}}>
              <button className="btn btn-sm btn-outline" disabled={page===0} onClick={()=>setPage(p=>p-1)}>← Prev</button>
              <span style={{padding:'6px 14px',fontSize:14}}>Page {page+1} of {totalPages}</span>
              <button className="btn btn-sm btn-outline" disabled={page>=totalPages-1} onClick={()=>setPage(p=>p+1)}>Next →</button>
            </div>
          )}
        </div>
      )}

      {/* QR Modal */}
      {qrModal&&(
        <div className="modal-overlay" onClick={()=>setQrModal(null)}>
          <div className="modal modal-sm" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">🔲 QR Code — {qrModal.name}</span>
              <button className="btn-icon" onClick={()=>setQrModal(null)}>✕</button>
            </div>
            <div className="modal-body" style={{textAlign:'center'}}>
              <div style={{fontWeight:700,fontSize:16,marginBottom:4}}>{qrModal.name}</div>
              <div style={{fontSize:12,color:'#9e9e9e',marginBottom:4}}>{qrModal.brand} · {qrModal.category}</div>
              <div style={{fontSize:16,fontWeight:800,color:'#1a237e',marginBottom:4}}>₹{parseFloat(qrModal.sellingPrice||0).toFixed(2)}</div>
              {qrModal.sku&&<div style={{fontSize:12,color:'#9e9e9e'}}>SKU: {qrModal.sku}</div>}
              {qrModal.barcode&&<div style={{fontSize:12,color:'#9e9e9e',marginBottom:16}}>Barcode: {qrModal.barcode}</div>}
              {qrModal.qrCodeImage ? (
                <img src={qrModal.qrCodeImage} alt="QR"
                  style={{maxWidth:280,width:'100%',borderRadius:8,boxShadow:'0 4px 16px rgba(0,0,0,0.15)',border:'1px solid #eee'}}/>
              ) : (
                <div style={{padding:40,color:'#9e9e9e',background:'#f5f5f5',borderRadius:8}}>
                  <div style={{fontSize:40}}>🔲</div>
                  <div>No QR generated</div>
                </div>
              )}
              <div style={{marginTop:20,display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
                {qrModal.qrCodeImage&&(
                  <button className="btn btn-primary btn-sm" onClick={()=>{
                    const a=document.createElement('a');
                    a.href=qrModal.qrCodeImage;
                    a.download=`QR_${qrModal.sku||qrModal.id}.png`;
                    a.click();
                    toast.success('QR downloaded!');
                  }}>⬇️ Download</button>
                )}
                <button className="btn btn-outline btn-sm" onClick={()=>handleRegenQR(qrModal)}>♻️ Regenerate</button>
                <button className="btn btn-outline btn-sm" onClick={()=>setQrModal(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal&&(
        <div className="modal-overlay">
          <div className="modal modal-xl">
            <div className="modal-header">
              <span className="modal-title">{editing?`✏️ Edit — ${editing.name}`:'+ Add New Product'}</span>
              <button className="btn-icon" onClick={()=>setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="grid grid-2">
                  <div className="form-group" style={{gridColumn:'1/-1'}}>
                    <label className="form-label">Product Name *</label>
                    <input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)} required placeholder="e.g. Surf Excel Easy Wash 1kg" style={{fontSize:16}}/>
                  </div>
                  <div className="form-group"><label className="form-label">Brand</label><input className="form-control" value={form.brand} onChange={e=>set('brand',e.target.value)} placeholder="e.g. HUL"/></div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={e=>set('category',e.target.value)}>
                      <option value="">Select Category</option>
                      {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">SKU <span style={{color:'#9e9e9e',fontWeight:400}}>(auto if blank)</span></label><input className="form-control" value={form.sku} onChange={e=>set('sku',e.target.value)} placeholder="Auto-generated"/></div>
                  <div className="form-group"><label className="form-label">Barcode <span style={{color:'#9e9e9e',fontWeight:400}}>(auto if blank)</span></label><input className="form-control" value={form.barcode} onChange={e=>set('barcode',e.target.value)} placeholder="Scan or leave blank"/></div>
                  <div className="form-group"><label className="form-label">Selling Price (₹) *</label><input className="form-control" type="number" step="0.01" value={form.sellingPrice} onChange={e=>set('sellingPrice',e.target.value)} required placeholder="Sale price" style={{fontWeight:700}}/></div>
                  <div className="form-group"><label className="form-label">MRP (₹)</label><input className="form-control" type="number" step="0.01" value={form.mrp} onChange={e=>set('mrp',e.target.value)} placeholder="Max retail price"/></div>
                  <div className="form-group"><label className="form-label">Purchase Price (₹)</label><input className="form-control" type="number" step="0.01" value={form.purchasePrice} onChange={e=>set('purchasePrice',e.target.value)} placeholder="Cost price"/></div>
                  <div className="form-group">
                    <label className="form-label">GST %</label>
                    <select className="form-control" value={form.gstPercentage} onChange={e=>set('gstPercentage',e.target.value)}>
                      {GST_RATES.map(r=><option key={r} value={r}>{r}%</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">HSN Code</label><input className="form-control" value={form.hsnCode} onChange={e=>set('hsnCode',e.target.value)} placeholder="e.g. 34022090"/></div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-control" value={form.unit} onChange={e=>set('unit',e.target.value)}>
                      {UNITS.map(u=><option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Discount %</label><input className="form-control" type="number" min="0" max="100" value={form.discountPercentage} onChange={e=>set('discountPercentage',e.target.value)}/></div>
                  <div className="form-group"><label className="form-label">Stock Quantity</label><input className="form-control" type="number" min="0" value={form.stockQuantity} onChange={e=>set('stockQuantity',e.target.value)}/></div>
                  <div className="form-group"><label className="form-label">Reorder Level</label><input className="form-control" type="number" min="0" value={form.reorderLevel} onChange={e=>set('reorderLevel',e.target.value)}/></div>
                  <div className="form-group">
                    <label className="form-label">Supplier</label>
                    <select className="form-control" value={form.supplierId} onChange={e=>set('supplierId',e.target.value)}>
                      <option value="">Select Supplier (optional)</option>
                      {suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{gridColumn:'1/-1'}}>
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows={2} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Optional description"/>
                  </div>
                </div>
                {!editing&&<div className="qr-note">🔲 QR code will be auto-generated with product name, barcode and price after saving.</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={()=>setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving?'⏳ Saving...':editing?'💾 Update Product':'➕ Add Product + Generate QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
