import React from 'react';
import { formatRWF } from '../utils/format';

export default function ReportsView({ branch, report, allBranchesView, onToggleScope }) {
  if (!report) return <div className="panel">Loading daily sales report...</div>;

  const { summary, topProducts, branchBreakdown, recentSales, date } = report;

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Daily Sales Report — {allBranchesView ? 'All Kigali Branches' : branch?.name}</h2>
            <p className="muted">Trading Date: {date}</p>
          </div>
          {onToggleScope && (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={allBranchesView}
                onChange={(e) => onToggleScope(e.target.checked)}
              />
              Combine all 3 branches
            </label>
          )}
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="muted small">Total Revenue</span>
            <strong>{formatRWF(summary.totalRevenue)}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Transactions</span>
            <strong>{summary.transactionCount}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Average Basket</span>
            <strong>{formatRWF(summary.averageBasket)}</strong>
          </div>
          <div className="kpi-card">
            <span className="muted small">Loyalty Discounts</span>
            <strong>{formatRWF(summary.totalDiscounts)}</strong>
          </div>
        </div>
      </section>

      <div className="two-col-panels">
        <section className="panel">
          <h3>Branch Performance Today</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Sales</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {branchBreakdown.map((b) => (
                  <tr key={b.branchId}>
                    <td><strong>{b.branchName}</strong></td>
                    <td>{b.transactions}</td>
                    <td>{formatRWF(b.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h3>Top Selling Products</h3>
          {topProducts.length === 0 ? (
            <div className="empty-state">No sales recorded for this selection yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Units</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p) => (
                    <tr key={p.productId}>
                      <td><strong>{p.productName}</strong></td>
                      <td>{p.unitsSold}</td>
                      <td>{formatRWF(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <h3>Recent Transactions</h3>
        {recentSales.length === 0 ? (
          <div className="empty-state">No transactions recorded today.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Branch</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Cashier</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.map((s) => (
                  <tr key={s.id}>
                    <td><code>{s.receiptNumber}</code></td>
                    <td>{s.branchName}</td>
                    <td>{s.customerName}</td>
                    <td>{s.paymentMethod}</td>
                    <td>{s.cashierName}</td>
                    <td><strong>{formatRWF(s.totalAmount)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
