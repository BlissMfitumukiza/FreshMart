const TOKEN_KEY = 'freshmart_auth_token';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY) || '',
  setToken: (token) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  },
  clear: () => localStorage.removeItem(TOKEN_KEY)
};

export function getAllowedTabs(role) {
  if (role === 'admin') {
    return [
      { id: 'admin', label: 'Admin Dashboard' },
      { id: 'branch', label: 'Branch Dashboard' },
      { id: 'pos', label: 'Point of Sale' },
      { id: 'inventory', label: 'Inventory' },
      { id: 'suppliers', label: 'Supplier Orders' },
      { id: 'loyalty', label: 'Loyalty' },
      { id: 'reports', label: 'Daily Reports' }
    ];
  }
  if (role === 'manager') {
    return [
      { id: 'branch', label: 'Branch Dashboard' },
      { id: 'pos', label: 'Point of Sale' },
      { id: 'inventory', label: 'Inventory' },
      { id: 'suppliers', label: 'Supplier Orders' },
      { id: 'loyalty', label: 'Loyalty' },
      { id: 'reports', label: 'Daily Reports' }
    ];
  }
  return [
    { id: 'pos', label: 'Point of Sale' },
    { id: 'loyalty', label: 'Loyalty' }
  ];
}
