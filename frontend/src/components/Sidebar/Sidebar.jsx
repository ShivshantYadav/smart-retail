import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

const nav = [
  { path: '/',         icon: '📊', label: 'Dashboard',    roles: null },
  { path: '/pos',      icon: '🛒', label: 'POS / Billing',roles: null },
  { path: '/billing',  icon: '🧾', label: 'Bills History', roles: null },
  { path: '/products', icon: '📦', label: 'Products',      roles: ['SUPER_ADMIN','STORE_ADMIN','MANAGER','INVENTORY_MANAGER'] },
  { path: '/inventory',icon: '🏪', label: 'Inventory',     roles: ['SUPER_ADMIN','STORE_ADMIN','MANAGER','INVENTORY_MANAGER'] },
  { path: '/customers',icon: '👥', label: 'Customers',     roles: null },
  { path: '/suppliers',icon: '🚚', label: 'Suppliers',     roles: ['SUPER_ADMIN','STORE_ADMIN','MANAGER'] },
  { path: '/reports',  icon: '📈', label: 'Reports',       roles: ['SUPER_ADMIN','STORE_ADMIN','MANAGER'] },
  { path: '/stores',   icon: '🏬', label: 'Stores',        roles: ['SUPER_ADMIN'] },
  { path: '/settings', icon: '⚙️', label: 'Settings',      roles: null },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const location = useLocation();

  const allowed = nav.filter(n => !n.roles || n.roles.includes(user?.role));

  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">SR</div>
          <div>
            <div className="logo-title">SmartRetail</div>
            <div className="logo-sub">PRO</div>
          </div>
        </div>

        <div className="sidebar-store">
          <div className="store-badge">{user?.storeName || 'All Stores'}</div>
        </div>

        <nav className="sidebar-nav">
          {allowed.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.charAt(0) || 'U'}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role?.replace('_', ' ')}</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
