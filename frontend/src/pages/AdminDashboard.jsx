import React, { useState } from 'react';
import { BarComparisonChart, PaymentDonutChart } from '../components/Charts';
import { formatRWF } from '../utils/format';

export default function AdminDashboard({
  dashboard,
  branches,
  users,
  onCreateUser,
  onToggleUser,
  onDeleteUser,
  onCreateBranch,
  onSelectBranch
}) {
  const [userForm, setUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'manager',
    branchId: String(branches[0]?.id || 1)
  });
  const [branchForm, setBranchForm] = useState({
    code: '',
    name: '',
    location: '',
    phone: ''
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!dashboard) {
    return <div className="panel">Loading FreshMart administrator overview...</div>;
  }

  const { summary, branchPerformance, paymentBreakdown, lowStockAlerts, date } = dashboard;

  async function handleUserSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const created = await onCreateUser({
        ...userForm,
        branchId: userForm.role === 'admin' ? null : Number(userForm.branchId)
      });
      setUserForm({
        fullName: '',
        email: '',
        password: '',
        role: 'manager',
        branchId: String(branches[0]?.id || 1)
      });
      setMessage(`Created ${created.role} account for ${created.fullName}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBranchSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const created = await onCreateBranch(branchForm);
      setBranchForm({ code: '', name: '', location: '', phone: '' });
      setMessage(`Added branch ${created.name} (${created.code}).`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>System Administrator Dashboard — All Kigali Branches</h2>
            <p className="muted">Consolidated chain overview · Trading Date: {date}</p>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="muted small">Chain Revenue Today</span>
            <strong>{formatRWF(summary.totalRevenue)}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Total Transactions</span>
            <strong>{summary.transactionCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Active Branches</span>
            <strong>{summary.totalBranches}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Low-Stock Alerts</span>
            <strong className={summary.lowStockCount > 0 ? 'text-warn' : ''}>{summary.lowStockCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Active Staff Accounts</span>
            <strong>{summary.activeUsersCount}</strong>
          </div>
        </div>
      </section>

      <div className="two-col-panels">
        <BarComparisonChart
          title="Branch Revenue Comparison"
          subtitle="Today's sales across Kigali"
          items={branchPerformance.map((b) => ({
            ...b,
            id: b.branchId,
            label: `${b.branchName} (${b.branchCode})`
          }))}
          valueKey="revenue"
          labelKey="label"
          subValueFormatter={(b) => `${b.transactions} sales`}
        />
        <PaymentDonutChart title="Chain Payment Mix" items={paymentBreakdown} />
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <section className="panel">
        <h3>Manage Branch & Staff Accounts</h3>
        <form className="grid-form" onSubmit={handleUserSubmit}>
          <input
            className="input"
            placeholder="Full Name"
            value={userForm.fullName}
            onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
            required
          />
          <input
            type="email"
            className="input"
            placeholder="Email (e.g. staff@freshmart.rw)"
            value={userForm.email}
            onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            required
          />
          <input
            type="password"
            className="input"
            placeholder="Initial Password"
            value={userForm.password}
            onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
            required
          />
          <select
            className="input"
            value={userForm.role}
            onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
          >
            <option value="manager">Branch Manager</option>
            <option value="cashier">POS Cashier</option>
            <option value="admin">System Admin</option>
          </select>
          {userForm.role !== 'admin' && (
            <select
              className="input"
              value={userForm.branchId}
              onChange={(e) => setUserForm({ ...userForm, branchId: e.target.value })}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
              ))}
            </select>
          )}
          <button type="submit" className="btn btn-primary">Create User Account</button>
        </form>

        <div className="table-wrap" style={{ marginTop: '14px' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Assigned Branch</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.fullName}</strong></td>
                  <td><code>{u.email}</code></td>
                  <td><span className="badge badge-ok">{u.role}</span></td>
                  <td>{u.branchName}</td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-ok' : 'badge-warn'}`}>
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    <div className="action-row">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onToggleUser(u.id, { isActive: !u.isActive })}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => onDeleteUser(u.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col-panels">
        <section className="panel">
          <h3>Branches Directory</h3>
          <form className="grid-form" onSubmit={handleBranchSubmit} style={{ marginBottom: '12px' }}>
            <input
              className="input"
              placeholder="Code (e.g. KGL-RM)"
              value={branchForm.code}
              onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Branch Name"
              value={branchForm.name}
              onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Location"
              value={branchForm.location}
              onChange={(e) => setBranchForm({ ...branchForm, location: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Phone"
              value={branchForm.phone}
              onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
              required
            />
            <button type="submit" className="btn btn-primary">Add Branch</button>
          </form>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Branch</th>
                  <th>Location</th>
                  <th>Inspect</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((b) => (
                  <tr key={b.id}>
                    <td><code>{b.code}</code></td>
                    <td><strong>{b.name}</strong></td>
                    <td>{b.location}</td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => onSelectBranch(b.id)}>
                        View Branch
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h3>Cross-Branch Low-Stock Alerts</h3>
          {lowStockAlerts.length === 0 ? (
            <div className="empty-state">No low-stock alerts across branches.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Branch</th>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockAlerts.map((item) => (
                    <tr key={`${item.branchId}-${item.id}`}>
                      <td><code>{item.branchCode}</code></td>
                      <td><code>{item.sku}</code></td>
                      <td>{item.name}</td>
                      <td><span className="badge badge-warn">{item.quantity} / {item.reorderLevel}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
