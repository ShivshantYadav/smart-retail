import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import './Login.css';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', email: '', otp: '', newPassword: '' });
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (!form.username || !form.password) return toast.error('Enter username and password');
    setLoading(true);
    try {
      await login(form.username, form.password);
      navigate('/');
      toast.success('Welcome back!');
    } catch {
      /* handled in interceptor */
    } finally {
      setLoading(false);
    }
  };

  // Demo login — directly pass credentials without relying on state update timing
  const handleDemoLogin = async (username, password) => {
    setForm(f => ({ ...f, username, password }));
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
      toast.success('Welcome back!');
    } catch {
      /* handled in interceptor */
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!form.email) return toast.error('Enter your email');
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email: form.email });
      setOtpSent(true);
      toast.success('OTP sent to your email');
    } catch {
      /* handled in interceptor */
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!form.otp || !form.newPassword) return toast.error('Fill all fields');
    setLoading(true);
    try {
      await authAPI.resetPassword({ email: form.email, otp: form.otp, newPassword: form.newPassword });
      toast.success('Password reset! Please login.');
      setMode('login');
      setOtpSent(false);
    } catch {
      /* handled in interceptor */
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: 'Super Admin',  u: 'superadmin',       p: 'SmartRetail@2024', color: '#1a237e' },
    { label: 'Store Admin',  u: 'admin.andheri',     p: 'SmartRetail@2024', color: '#1565c0' },
    { label: 'Manager',      u: 'manager.andheri',   p: 'SmartRetail@2024', color: '#0277bd' },
    { label: 'Cashier',      u: 'cashier1.andheri',  p: 'SmartRetail@2024', color: '#00838f' },
  ];

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <div className="brand-logo">SR</div>
          <h1>SmartRetail PRO</h1>
          <p>Enterprise POS &amp; Retail Management Platform</p>
        </div>
        <div className="login-features">
          {[
            '🛒 Fast QR-Scan POS Billing',
            '📊 Real-time Analytics Dashboard',
            '📦 Smart Inventory Management',
            '👥 Customer Loyalty Program',
            '📱 WhatsApp Bill Delivery',
            '🔐 OTP Secured Login',
          ].map(f => (
            <div key={f} className="feature-item">{f}</div>
          ))}
        </div>

        {/* Demo accounts — one click login */}
        <div className="demo-accounts">
          <p className="demo-title">⚡ One-Click Demo Login</p>
          <div className="demo-grid">
            {demoAccounts.map(a => (
              <button
                key={a.u}
                className="demo-btn"
                style={{ borderColor: a.color, color: a.color }}
                disabled={loading}
                onClick={() => handleDemoLogin(a.u, a.p)}
              >
                {loading ? '...' : a.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-card-header">
            <div className="login-logo">SR</div>
            <h2>{mode === 'login' ? 'Sign In' : 'Reset Password'}</h2>
            <p>
              {mode === 'login'
                ? 'Enter your credentials to continue'
                : "We'll send an OTP to your email"}
            </p>
          </div>

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="login-form">
              <div className="form-group">
                <label className="form-label">Username</label>
                <input
                  className="form-control"
                  placeholder="Enter username"
                  value={form.username}
                  onChange={e => set('username', e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  className="form-control"
                  type="password"
                  placeholder="Enter password"
                  value={form.password}
                  onChange={e => set('password', e.target.value)}
                  required
                />
              </div>
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={loading}
                style={{ width: '100%' }}
              >
                {loading ? 'Signing In...' : '🔐 Sign In'}
              </button>
              <button type="button" className="link-btn" onClick={() => setMode('forgot')}>
                Forgot password?
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD — SEND OTP */}
          {mode === 'forgot' && !otpSent && (
            <form onSubmit={handleSendOtp} className="login-form">
              <div className="form-group">
                <label className="form-label">Registered Email</label>
                <input
                  className="form-control"
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={e => set('email', e.target.value)}
                  required
                />
              </div>
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={loading}
                style={{ width: '100%' }}
              >
                {loading ? 'Sending...' : '📧 Send OTP'}
              </button>
              <button type="button" className="link-btn" onClick={() => setMode('login')}>
                ← Back to Login
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD — ENTER OTP */}
          {mode === 'forgot' && otpSent && (
            <form onSubmit={handleResetPassword} className="login-form">
              <div className="otp-info">📧 OTP sent to {form.email}</div>
              <div className="form-group">
                <label className="form-label">OTP Code</label>
                <input
                  className="form-control otp-input"
                  placeholder="Enter 6-digit OTP"
                  maxLength={6}
                  value={form.otp}
                  onChange={e => set('otp', e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  className="form-control"
                  type="password"
                  placeholder="New password"
                  value={form.newPassword}
                  onChange={e => set('newPassword', e.target.value)}
                  required
                />
              </div>
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={loading}
                style={{ width: '100%' }}
              >
                {loading ? 'Resetting...' : '✅ Reset Password'}
              </button>
              <button
                type="button"
                className="link-btn"
                onClick={() => { setMode('login'); setOtpSent(false); }}
              >
                ← Back to Login
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
