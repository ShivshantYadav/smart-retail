// src/components/Header/Header.jsx
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Header.css';

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="header no-print">
      <div className="header-left">
        <button className="menu-btn" onClick={onMenuClick}>☰</button>
        <div className="header-title">
          <span className="breadcrumb-store">{user?.storeName || 'SmartRetail PRO'}</span>
        </div>
      </div>
      <div className="header-right">
        <div className="header-time" id="clock" />
        <div className="header-user">
          <div className="header-avatar">{user?.name?.charAt(0) || 'U'}</div>
          <div className="header-info">
            <div className="header-name">{user?.name}</div>
            <div className="header-role">{user?.role?.replace(/_/g, ' ')}</div>
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Logout">⏻</button>
        </div>
      </div>
    </header>
  );
}
