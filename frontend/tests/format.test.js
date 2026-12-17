import { describe, expect, test } from 'vitest';
import { calculateCartTotals, formatRWF } from '../src/utils/format';
import { getAllowedTabs } from '../src/services/authService';

describe('FreshMart frontend formatting, POS calculations & RBAC tabs', () => {
  test('formatRWF formats Rwandan Franc amounts cleanly', () => {
    expect(formatRWF(1500)).toBe('1,500 RWF');
    expect(formatRWF(0)).toBe('0 RWF');
  });

  test('calculateCartTotals computes subtotal, clamped loyalty discount, and earned points', () => {
    const items = [
      { productId: 1, unitPrice: 1500, quantity: 2 },
      { productId: 2, unitPrice: 500, quantity: 3 }
    ];
    const result = calculateCartTotals(items, 100, 250);
    expect(result.subtotal).toBe(4500);
    expect(result.appliedPoints).toBe(100);
    expect(result.discount).toBe(1000);
    expect(result.total).toBe(3500);
    expect(result.estimatedEarnedPoints).toBe(7);
  });

  test('getAllowedTabs enforces role-specific navigation for admin, manager, and cashier', () => {
    expect(getAllowedTabs('admin').map((t) => t.id)).toContain('admin');
    expect(getAllowedTabs('manager').map((t) => t.id)).not.toContain('admin');
    expect(getAllowedTabs('manager').map((t) => t.id)).toContain('branch');
    expect(getAllowedTabs('cashier').map((t) => t.id)).toEqual(['pos', 'loyalty']);
  });
});
