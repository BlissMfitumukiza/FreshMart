import React, { useState } from 'react';
import { formatRWF } from '../utils/format';

export default function SuppliersView({ branch, suppliers, inventory, orders, onCreateOrder, onReceiveOrder }) {
  const [form, setForm] = useState({
    supplierId: suppliers[0]?.id || 1,
    productId: inventory[0]?.id || 1,
    quantity: '30',
    unitCost: '1200'
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await onCreateOrder({
        branchId: branch.id,
        supplierId: Number(form.supplierId),
        productId: Number(form.productId),
        quantity: Number(form.quantity),
        unitCost: Number(form.unitCost)
      });
      setMessage(`Purchase order created for ${branch.name}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <section className="panel">
        <h2>Create Supplier Purchase Order — {branch?.name}</h2>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <form className="grid-form" onSubmit={handleSubmit}>
          <select
            className="input"
            value={form.supplierId}
            onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
            ))}
          </select>
          <select
            className="input"
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
          >
            {inventory.map((p) => (
              <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            className="input"
            placeholder="Quantity"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            required
          />
          <input
            type="number"
            min="0"
            className="input"
            placeholder="Unit Cost (RWF)"
            value={form.unitCost}
            onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
            required
          />
          <button type="submit" className="btn btn-primary">Place Purchase Order</button>
        </form>
      </section>

      <section className="panel">
        <h3>Purchase Orders ({branch?.name})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>PO #</th>
                <th>Supplier</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Total Cost</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((po) => (
                <tr key={po.id}>
                  <td><code>{po.poNumber}</code></td>
                  <td>{po.supplierName}</td>
                  <td>{po.productName}</td>
                  <td>{po.quantity}</td>
                  <td>{formatRWF(po.totalCost)}</td>
                  <td>
                    <span className={`badge ${po.status === 'RECEIVED' ? 'badge-ok' : 'badge-warn'}`}>
                      {po.status}
                    </span>
                  </td>
                  <td>
                    {po.status === 'PENDING' ? (
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => onReceiveOrder(po.id)}>
                        Receive Delivery
                      </button>
                    ) : (
                      <span className="muted small">Stocked</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h3>Approved Kigali Suppliers</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Category</th>
                <th>Contact Person</th>
                <th>Phone</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.category}</td>
                  <td>{s.contactPerson}</td>
                  <td>{s.phone}</td>
                  <td>{s.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
