import { describe, expect, test } from 'vitest';
import { calculateCartTotals, formatRWF } from '../src/utils/format';

describe('FreshMart frontend formatting & POS calculations', () => {
  test('formatRWF formats Rwandan Franc amounts cleanly', () => {
    expect(formatRWF(1500)).toBe('1,500 RWF');
    expect(formatRWF(0)).toBe('0 RWF');
  });

  test('calculateCartTotals computes subtotal, clamped loyalty discount, and earned points', () => {
    const items = [
      { productId: 1, unitPrice: 1500, quantity: 2 },
      { productId: 2, unitPrice: 500, quantity: 3 }
    ];
    // subtotal = 4500, redeem 100 pts -> 1000 RWF discount, total = 3500, earned = 7 pts
    const result = calculateCartTotals(items, 100, 250);
    expect(result.subtotal).toBe(4500);
    expect(result.appliedPoints).toBe(100);
    expect(result.discount).toBe(1000);
    expect(result.total).toBe(3500);
    expect(result.estimatedEarnedPoints).toBe(7);
  });
});
