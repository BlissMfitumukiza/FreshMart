export function formatRWF(amount) {
  return `${Number(amount || 0).toLocaleString('en-US')} RWF`;
}

export function calculateCartTotals(cartItems, redeemPoints = 0, availablePoints = 0) {
  const subtotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const clampedPoints = Math.min(
    Math.max(0, Number(redeemPoints || 0)),
    Math.max(0, Number(availablePoints || 0)),
    Math.floor(subtotal / 10)
  );
  const discount = clampedPoints * 10;
  const total = Math.max(0, subtotal - discount);
  const estimatedEarnedPoints = Math.floor(total / 500);
  return {
    subtotal,
    appliedPoints: clampedPoints,
    discount,
    total,
    estimatedEarnedPoints
  };
}
