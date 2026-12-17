import React, { useState } from 'react';
import { formatRWF } from '../utils/format';

export default function InventoryView({ branch, inventory, suppliers, onAdjustStock, onCreateProduct }) {
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: 'Dairy & Beverages',
    unitPrice: '',
    reorderLevel: '15',
    supplierId: suppliers[0]?.id || '',
    initialStock: '25'
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const displayed = onlyLowStock ? inventory.filter((i) => i.lowStock) : inventory;
  const lowCount = inventory.filter((i) => i.lowStock).length;

  async function handleAddProduct(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await onCreateProduct({
        ...form,
        unitPrice: Number(form.unitPrice),
        reorderLevel: Number(form.reorderLevel),
        supplierId: form.supplierId ? Number(form.supplierId) : null,
        initialStock: Number(form.initialStock)
      });
      setForm({
        sku: '',
        name: '',
        category: 'Dairy & Beverages',
        unitPrice: '',
        reorderLevel: '15',
        supplierId: suppliers[0]?.id || '',
        initialStock: '25'
      });
      setMessage('Product added across all 3 Kigali branches.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Inventory Control — {branch?.name}</h2>
            <p className="muted">
              {inventory.length} SKUs tracked · <strong>{lowCount}</strong> low-stock alerts
            </p>
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={onlyLowStock}
              onChange={(e) => setOnlyLowStock(e.target.checked)}
            />
            Show low stock only
          </label>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Quick Restock</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((item) => (
                <tr key={item.id}>
                  <td><code>{item.sku}</code></td>
                  <td><strong>{item.name}</strong></td>
                  <td>{item.category}</td>
                  <td>{item.supplierName}</td>
                  <td>{formatRWF(item.unitPrice)}</td>
                  <td>{item.quantity}</td>
                  <td>
                    <span className={`badge ${item.lowStock ? 'badge-warn' : 'badge-ok'}`}>
                      {item.lowStock ? `Low (≤ ${item.reorderLevel})` : 'Healthy'}
                    </span>
                  </td>
                  <td>
                    <div className="action-row">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onAdjustStock(branch.id, item.id, { quantityDelta: 10 })}
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => onAdjustStock(branch.id, item.id, { quantityDelta: -1 })}
                        disabled={item.quantity <= 0}
                      >
                        -1
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h3>Add New Product to Catalog</h3>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <form className="grid-form" onSubmit={handleAddProduct}>
          <input
            className="input"
            placeholder="SKU (e.g. FM-1020)"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            required
          />
          <input
            className="input"
            placeholder="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <select
            className="input"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            <option>Dairy & Beverages</option>
            <option>Fresh Produce</option>
            <option>Pantry & Grains</option>
            <option>Household & Care</option>
            <option>Bakery</option>
          </select>
          <input
            className="input"
            type="number"
            min="0"
            placeholder="Unit Price (RWF)"
            value={form.unitPrice}
            onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
            required
          />
          <input
            className="input"
            type="number"
            min="1"
            placeholder="Reorder Level"
            value={form.reorderLevel}
            onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
          />
          <select
            className="input"
            value={form.supplierId}
            onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input
            className="input"
            type="number"
            min="0"
            placeholder="Initial Stock / Branch"
            value={form.initialStock}
            onChange={(e) => setForm({ ...form, initialStock: e.target.value })}
          />
          <button type="submit" className="btn btn-primary">Add Product</button>
        </form>
      </section>
    </div>
  );
}
