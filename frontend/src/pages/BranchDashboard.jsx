import React from 'react';
import { BarComparisonChart, PaymentDonutChart } from '../components/Charts';
import { formatRWF } from '../utils/format';

export default function BranchDashboard({ dashboard, onNavigate }) {
  if (!dashboard) {
    return <div className="panel">Loading branch dashboard...</div>;
  }

  const { branch, date, summary, topProducts, paymentBreakdown, lowStockItems, recentSales } = dashboard;

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>{branch.name} — Branch Dashboard</h2>
            <p className="muted">
              Code: <code>{branch.code}</code> · {branch.location} · Trading Date: {date}
            </p>
          </div>
          <div className="action-row">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('pos')}>
              Open POS Terminal
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('inventory')}>
              Manage Inventory
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="muted small">Today&apos;s Revenue</span>
            <strong>{formatRWF(summary.totalRevenue)}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Transactions</span>
            <strong>{summary.transactionCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Tracked Products</span>
            <strong>{summary.totalProducts}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Low-Stock Alerts</span>
            <strong className={summary.lowStockCount > 0 ? 'text-warn' : ''}>{summary.lowStockCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Pending Supplier POs</span>
            <strong>{summary.pendingOrdersCount}</strong>
          </div>
        </div>
      </section>

      <div className="two-col-panels">
        <BarComparisonChart
          title="Top Selling Products Today"
          subtitle={branch.name}
          items={topProducts.map((p) => ({ ...p, label: p.productName }))}
          valueKey="revenue"
          labelKey="label"
          subValueFormatter={(item) => `${item.unitsSold} units`}
        />
        <PaymentDonutChart title="Payment Methods" items={paymentBreakdown} />
      </div>

      <div className="two-col-panels">
        <section className="panel">
          <h3>Low-Stock Alerts</h3>
          {lowStockItems.length === 0 ? (
            <div className="empty-state">All branch stock levels are healthy.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Reorder At</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.map((item) => (
                    <tr key={item.id}>
                      <td><code>{item.sku}</code></td>
                      <td><strong>{item.name}</strong></td>
                      <td><span className="badge badge-warn">{item.quantity}</span></td>
                      <td>{item.reorderLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <h3>Recent Branch Receipts</h3>
          {recentSales.length === 0 ? (
            <div className="empty-state">No sales recorded today.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Receipt</th>
                    <th>Customer</th>
                    <th>Method</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((s) => (
                    <tr key={s.id}>
                      <td><code>{s.receiptNumber}</code></td>
                      <td>{s.customerName}</td>
                      <td>{s.paymentMethod}</td>
                      <td><strong>{formatRWF(s.totalAmount)}</strong></td>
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
