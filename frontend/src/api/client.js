import { authStorage } from '../services/authService';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

async function request(path, options = {}) {
  const token = authStorage.getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login' && unauthorizedHandler) {
    unauthorizedHandler();
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),

  getBranches: () => request('/branches'),
  getBranchDashboard: (branchId) => request(`/branch/dashboard${branchId ? `?branchId=${branchId}` : ''}`),

  getAdminDashboard: () => request('/admin/dashboard'),
  getAdminUsers: () => request('/admin/users'),
  createAdminUser: (payload) => request('/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateAdminUser: (id, payload) => request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteAdminUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  createBranch: (payload) => request('/admin/branches', { method: 'POST', body: JSON.stringify(payload) }),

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
