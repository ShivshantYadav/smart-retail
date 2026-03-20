import React, { useEffect, useState, useCallback } from 'react';
import { billingAPI, analyticsAPI, productAPI, customerAPI, storeAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import './Dashboard.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

export default function Dashboard() {
  const { user } = useAuth();
  const [storeId, setStoreId] = useState(null);
  const [dash, setDash] = useState({ todayRevenue: 0, monthlyRevenue: 0, todayBills: 0 });
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [custStats, setCustStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);

  // Resolve storeId on mount
  useEffect(() => {
    const init = async () => {
      if (user?.storeId) {
        setStoreId(user.storeId);
      } else if (user?.role === 'SUPER_ADMIN') {
        // Super admin — load all stores and use first one
        try {
          const res = await storeAPI.getAll();
          const storeList = res.data || [];
          setStores(storeList);
          if (storeList.length > 0) {
            setStoreId(storeList[0].id);
            setSelectedStore(storeList[0].id);
          }
        } catch (e) {
          console.error('Could not load stores:', e);
        }
      }
    };
    init();
  }, [user]);

  const load = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    try {
      const [d, s, t, ls, cs] = await Promise.allSettled([
        billingAPI.dashboard(storeId),
        analyticsAPI.summary(storeId, 30),
        analyticsAPI.salesTrend(storeId, 14),
        productAPI.lowStock(storeId),
        customerAPI.getStats(storeId),
      ]);
      if (d.status === 'fulfilled') setDash(d.value.data);
      if (s.status === 'fulfilled') setSummary(s.value.data);
      if (t.status === 'fulfilled') setTrend(t.value.data);
      if (ls.status === 'fulfilled') setLowStock((ls.value.data || []).slice(0, 5));
      if (cs.status === 'fulfilled') setCustStats(cs.value.data);
    } catch (e) {
      console.error('Dashboard load error:', e);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => { load(); }, [load]);

  const fmt = (n) => {
    const num = parseFloat(n) || 0;
    if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
    return `₹${num.toFixed(0)}`;
  };

  const lineData = {
    labels: trend.map(t => new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })),
    datasets: [{
      label: 'Revenue (₹)',
      data: trend.map(t => parseFloat(t.revenue) || 0),
      borderColor: '#1a237e',
      backgroundColor: 'rgba(26,35,126,0.08)',
      borderWidth: 2.5,
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#1a237e',
      pointRadius: 4,
    }],
  };

  const chartOpts = {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: ctx => `₹${ctx.raw.toLocaleString('en-IN')}` } }
    },
    scales: {
      y: { ticks: { callback: v => fmt(v) }, grid: { color: '#f0f0f0' } },
      x: { grid: { display: false } }
    },
  };

  const tierColors = ['#cd7f32', '#c0c0c0', '#ffd700', '#e5e4e2'];
  const tierData = custStats ? {
    labels: ['Bronze', 'Silver', 'Gold', 'Platinum'],
    datasets: [{
      data: [custStats.bronze || 0, custStats.silver || 0, custStats.gold || 0, custStats.platinum || 0],
      backgroundColor: tierColors,
      borderWidth: 2
    }],
  } : null;

  if (!storeId && user?.role === 'SUPER_ADMIN' && stores.length === 0) {
    return (
      <div className="dashboard">
        <div className="page-header">
          <div className="page-title">📊 Dashboard</div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🏬</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1a237e' }}>No Stores Found</div>
          <div style={{ color: '#9e9e9e', marginTop: 8 }}>Go to <b>Stores</b> in the sidebar to create your first store.</div>
        </div>
      </div>
    );
  }

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <div className="page-title">📊 Dashboard</div>
          <div className="page-subtitle">
            Welcome back, {user?.name} — {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Store selector for Super Admin */}
          {user?.role === 'SUPER_ADMIN' && stores.length > 0 && (
            <select className="form-control" style={{ width: 220 }}
              value={selectedStore || ''}
              onChange={e => { setStoreId(Number(e.target.value)); setSelectedStore(Number(e.target.value)); }}>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <button className="btn btn-outline btn-sm" onClick={load}>🔄 Refresh</button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <StatCard icon="💰" label="Today's Revenue"  value={fmt(dash.todayRevenue)}   sub="Sales today"    color="#1a237e" />
        <StatCard icon="📅" label="Monthly Revenue"  value={fmt(dash.monthlyRevenue)} sub="This month"     color="#1565c0" />
        <StatCard icon="🧾" label="Today's Bills"    value={dash.todayBills || 0}     sub="Transactions"   color="#2e7d32" />
        <StatCard icon="📦" label="Low Stock Items"  value={lowStock.length}          sub="Need reorder"   color="#e65100" />
      </div>

      {/* Charts */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">📈 Sales Trend (14 Days)</span></div>
          {trend.length > 0
            ? <Line data={lineData} options={chartOpts} />
            : <div className="empty-state"><div className="empty-state-text">No sales data yet</div></div>}
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">👥 Customer Tiers</span></div>
          {tierData && tierData.datasets[0].data.some(v => v > 0)
            ? <div style={{ maxWidth: 280, margin: '0 auto' }}>
                <Doughnut data={tierData} options={{ plugins: { legend: { position: 'bottom' } } }} />
              </div>
            : <div className="empty-state"><div className="empty-state-icon">👥</div><div className="empty-state-text">No customers yet</div></div>}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header"><span className="card-title">🏆 Top Products (30 days)</span></div>
          {summary?.topProducts?.length > 0
            ? <div className="top-products">
                {summary.topProducts.slice(0, 8).map((p, i) => (
                  <div key={i} className="top-product-item">
                    <span className="rank">#{i + 1}</span>
                    <span className="product-name">{p[1]}</span>
                    <span className="product-qty">{p[2]} sold</span>
                    <span className="product-rev">₹{parseFloat(p[3]).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            : <div className="empty-state"><div className="empty-state-text">No sales data yet</div></div>}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">⚠️ Low Stock Alerts</span>
            <span className="badge badge-warning">{lowStock.length} items</span>
          </div>
          {lowStock.length > 0
            ? <div className="low-stock-list">
                {lowStock.map(p => (
                  <div key={p.id} className="low-stock-item">
                    <div>
                      <div className="ls-name">{p.name}</div>
                      <div className="ls-brand">{p.brand} · {p.category}</div>
                    </div>
                    <div className="ls-qty">
                      <span className={`badge ${p.stockQuantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                        {p.stockQuantity} left
                      </span>
                      <div className="ls-reorder">Reorder: {p.reorderQuantity}</div>
                    </div>
                  </div>
                ))}
              </div>
            : <div className="empty-state"><div className="empty-state-icon">✅</div><div className="empty-state-text">All stock levels healthy!</div></div>}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="stat-card" style={{ borderTop: `4px solid ${color}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 28 }}>{icon}</span>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 18 }}>{icon}</span>
        </div>
      </div>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label" style={{ marginTop: 6 }}>{label}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
}
