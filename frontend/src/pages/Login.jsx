import React, { useState } from 'react';

const DEMO_ACCOUNTS = [
  { label: 'System Admin (HQ)', email: 'admin@freshmart.rw', pass: 'Admin@123' },
  { label: 'Kigali Heights Manager', email: 'kigaliheights@freshmart.rw', pass: 'Branch@123' },
  { label: 'Kimironko Manager', email: 'kimironko@freshmart.rw', pass: 'Branch@123' },
  { label: 'Nyabugogo Manager', email: 'nyabugogo@freshmart.rw', pass: 'Branch@123' },
  { label: 'Cashier (Kigali Heights)', email: 'cashier.ht@freshmart.rw', pass: 'Cashier@123' }
];

export default function Login({ onLogin, health }) {
  const [email, setEmail] = useState('admin@freshmart.rw');
  const [password, setPassword] = useState('Admin@123');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onLogin({ email, password });
    } catch (err) {
      setError(err.message || 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark">FM</div>
          <div>
            <h1>FreshMart Kigali</h1>
            <p className="muted small">Multi-Branch Supermarket Management System</p>
          </div>
        </div>

        <p className="muted small">
          Sign in with your branch or administrator account. The backend enforces role and branch access automatically.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="checkout-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@freshmart.rw"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In to FreshMart'}
          </button>
        </form>

        <div className="demo-accounts">
          <div className="small muted">Quick-fill account (for testing):</div>
          <div className="demo-pills">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                className="demo-pill"
                onClick={() => {
                  setEmail(acct.email);
                  setPassword(acct.pass);
                  setError('');
                }}
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>

        <div className="login-footer">
          <span className={`status-pill ${health ? 'online' : 'offline'}`}>
            <span className="dot" />
            {health ? `API Online (${health.storage})` : 'Checking API...'}
          </span>
        </div>
      </div>
    </div>
  );
}
