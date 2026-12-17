import React from 'react';
import { formatRWF } from '../utils/format';

const CHART_COLORS = ['#0f7b4b', '#1d4ed8', '#d97706', '#7c3aed', '#0891b2'];

export function BarComparisonChart({ title, subtitle, items, valueKey = 'revenue', labelKey = 'label', subValueFormatter }) {
  const maxVal = Math.max(1, ...items.map((item) => Number(item[valueKey] || 0)));

  return (
    <div className="panel chart-panel">
      <div className="chart-header">
        <h3>{title}</h3>
        {subtitle && <span className="muted small">{subtitle}</span>}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">No chart data recorded yet.</div>
      ) : (
        <div className="bar-chart">
          {items.map((item, idx) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.max(4, Math.round((val / maxVal) * 100));
            const color = CHART_COLORS[idx % CHART_COLORS.length];
            return (
              <div key={item.id || item[labelKey] || idx} className="bar-row">
                <div className="bar-meta">
                  <span className="bar-label">{item[labelKey]}</span>
                  <span className="bar-value">
                    {formatRWF(val)}
                    {subValueFormatter ? <span className="muted small"> · {subValueFormatter(item)}</span> : null}
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%`, backgroundColor: color }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PaymentDonutChart({ title, items }) {
  const total = items.reduce((sum, i) => sum + Number(i.amount || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = items.map((item, idx) => {
    const share = total > 0 ? Number(item.amount || 0) / total : 0;
    const dash = share * circumference;
    const seg = {
      ...item,
      sharePct: Math.round(share * 100),
      dash,
      offset,
      color: CHART_COLORS[idx % CHART_COLORS.length]
    };
    offset += dash;
    return seg;
  });

  return (
    <div className="panel chart-panel">
      <div className="chart-header">
        <h3>{title}</h3>
        <span className="muted small">Total: {formatRWF(total)}</span>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">No payment breakdown available yet.</div>
      ) : (
        <div className="donut-layout">
          <svg viewBox="0 0 140 140" className="donut-svg" role="img" aria-label={title}>
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#e5ece8" strokeWidth="18" />
            {segments.map((seg) => (
              <circle
                key={seg.method}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                strokeDashoffset={-seg.offset}
                transform="rotate(-90 70 70)"
              />
            ))}
            <text x="70" y="67" textAnchor="middle" className="donut-total-num">
              {items.reduce((sum, i) => sum + Number(i.count || 0), 0)}
            </text>
            <text x="70" y="84" textAnchor="middle" className="donut-total-label">
              sales
            </text>
          </svg>

          <div className="donut-legend">
            {segments.map((seg) => (
              <div key={seg.method} className="legend-row">
                <span className="legend-swatch" style={{ backgroundColor: seg.color }} />
                <span className="legend-name">{seg.method}</span>
                <span className="legend-val">
                  {seg.sharePct}% ({formatRWF(seg.amount)})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
