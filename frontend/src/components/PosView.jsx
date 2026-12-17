import React, { useMemo, useState } from 'react';
import { calculateCartTotals, formatRWF } from '../utils/format';

export default function PosView({ branch, inventory, customers, onCheckout }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Mobile Money');
  const [cashierName, setCashierName] = useState('Aline M.');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');

  const categories = useMemo(
    () => ['All', ...new Set(inventory.map((item) => item.category))],
    [inventory]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchCat = category === 'All' || item.category === category;
      const matchQuery = !q || item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [inventory, search, category]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.id) === String(selectedCustomerId)) || null,
    [customers, selectedCustomerId]
  );

  const totals = useMemo(
    () => calculateCartTotals(cart, redeemPoints, selectedCustomer ? selectedCustomer.points : 0),
    [cart, redeemPoints, selectedCustomer]
  );

  function addToCart(product) {
    setError('');
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          setError(`Only ${product.quantity} units of ${product.name} available in ${branch?.name}.`);
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      if (product.quantity <= 0) {
        setError(`${product.name} is out of stock at this branch.`);
        return prev;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          unitPrice: product.unitPrice,
          maxStock: product.quantity,
          quantity: 1
        }
      ];
    });
  }

  function updateQty(productId, delta) {
    setError('');
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > item.maxStock) {
            setError(`Maximum available stock is ${item.maxStock}.`);
            return item;
          }
          return { ...item, quantity: next };
        })
        .filter(Boolean)
    );
  }

  async function handleCompleteSale(e) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const sale = await onCheckout({
        branchId: branch.id,
        customerId: selectedCustomer ? selectedCustomer.id : null,
        cashierName,
        paymentMethod,
        redeemPoints: totals.appliedPoints,
        items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity }))
      });
      setReceipt(sale);
      setCart([]);
      setRedeemPoints(0);
      setSelectedCustomerId('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pos-layout">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Point of Sale — {branch?.name}</h2>
            <p className="muted">Tap products to add to the checkout basket</p>
          </div>
          <div className="filters-row">
            <input
              type="search"
              className="input"
              placeholder="Search SKU or product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="product-grid">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              type="button"
              className={`product-card ${product.quantity === 0 ? 'out-of-stock' : ''}`}
              onClick={() => addToCart(product)}
              disabled={product.quantity === 0}
            >
              <div className="product-card-top">
                <span className="sku-tag">{product.sku}</span>
                <span className={`badge ${product.lowStock ? 'badge-warn' : 'badge-ok'}`}>
                  {product.quantity} in stock
                </span>
              </div>
              <div className="product-name">{product.name}</div>
              <div className="product-meta">
                <span className="muted">{product.category}</span>
                <strong className="price">{formatRWF(product.unitPrice)}</strong>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="panel cart-panel">
        <h2>Current Basket</h2>
        {error && <div className="alert alert-error">{error}</div>}

        {cart.length === 0 ? (
          <div className="empty-state">No items in basket yet. Select products on the left.</div>
        ) : (
          <div className="cart-items">
            {cart.map((item) => (
              <div key={item.productId} className="cart-item">
                <div>
                  <div className="cart-item-name">{item.name}</div>
                  <div className="muted small">{formatRWF(item.unitPrice)} each</div>
                </div>
                <div className="qty-controls">
                  <button type="button" className="btn-icon" onClick={() => updateQty(item.productId, -1)}>-</button>
                  <span>{item.quantity}</span>
                  <button type="button" className="btn-icon" onClick={() => updateQty(item.productId, 1)}>+</button>
                </div>
                <div className="cart-line-total">{formatRWF(item.unitPrice * item.quantity)}</div>
              </div>
            ))}
          </div>
        )}

        <form className="checkout-form" onSubmit={handleCompleteSale}>
          <label className="field">
            <span>Loyalty Customer</span>
            <select
              className="input"
              value={selectedCustomerId}
              onChange={(e) => {
                setSelectedCustomerId(e.target.value);
                setRedeemPoints(0);
              }}
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.loyaltyCode} · {c.points} pts)
                </option>
              ))}
            </select>
          </label>

          {selectedCustomer && (
            <label className="field">
              <span>Redeem Points (1 pt = 10 RWF · Max {selectedCustomer.points} pts)</span>
              <input
                type="number"
                min="0"
                max={selectedCustomer.points}
                className="input"
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(Number(e.target.value || 0))}
              />
            </label>
          )}

          <div className="two-col">
            <label className="field">
              <span>Payment Method</span>
              <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="Mobile Money">Mobile Money</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
              </select>
            </label>
            <label className="field">
              <span>Cashier</span>
              <input
                type="text"
                className="input"
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="totals-box">
            <div className="totals-row"><span>Subtotal</span><span>{formatRWF(totals.subtotal)}</span></div>
            <div className="totals-row"><span>Loyalty Discount</span><span>-{formatRWF(totals.discount)}</span></div>
            <div className="totals-row total-final"><span>Total Due</span><span>{formatRWF(totals.total)}</span></div>
            {selectedCustomer && (
              <div className="totals-row small muted">
                <span>Points to Earn</span>
                <span>+{totals.estimatedEarnedPoints} pts</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={cart.length === 0 || submitting}
          >
            {submitting ? 'Processing Sale...' : `Complete Sale · ${formatRWF(totals.total)}`}
          </button>
        </form>

        {receipt && (
          <div className="receipt-card">
            <div className="receipt-header">
              <strong>Sale Completed · {receipt.receiptNumber}</strong>
              <button type="button" className="btn-link" onClick={() => setReceipt(null)}>Dismiss</button>
            </div>
            <p className="small">
              Paid {formatRWF(receipt.totalAmount)} via {receipt.paymentMethod}.
              {receipt.pointsEarned > 0 && ` Earned ${receipt.pointsEarned} loyalty pts.`}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
