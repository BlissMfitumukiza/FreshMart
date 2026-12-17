const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getBranches: () => request('/branches'),
  getInventory: (branchId) => request(`/inventory?branchId=${branchId}`),
  createProduct: (payload) => request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  adjustInventory: (branchId, productId, payload) =>
    request(`/inventory/${branchId}/${productId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getCustomers: (search = '') => request(`/customers?search=${encodeURIComponent(search)}`),
  createCustomer: (payload) => request('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  getSuppliers: () => request('/suppliers'),
  getOrders: (branchId) => request(`/orders${branchId ? `?branchId=${branchId}` : ''}`),
  createOrder: (payload) => request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  receiveOrder: (orderId) => request(`/orders/${orderId}/receive`, { method: 'PATCH' }),
  getSalesReport: (branchId, date) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (date) params.set('date', date);
    return request(`/sales?${params.toString()}`);
  },
  createSale: (payload) => request('/sales', { method: 'POST', body: JSON.stringify(payload) })
};
