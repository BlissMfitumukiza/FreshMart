import React, { useCallback, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler } from './api/client';
import { authStorage, getAllowedTabs } from './services/authService';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import BranchDashboard from './pages/BranchDashboard';
import PosView from './components/PosView';
import InventoryView from './components/InventoryView';
import SuppliersView from './components/SuppliersView';
import LoyaltyView from './components/LoyaltyView';
import ReportsView from './components/ReportsView';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState('pos');
  const [health, setHealth] = useState(null);
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(1);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [salesReport, setSalesReport] = useState(null);
  const [branchDashboard, setBranchDashboard] = useState(null);
  const [adminDashboard, setAdminDashboard] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [allBranchesReport, setAllBranchesReport] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const handleSignOut = useCallback(async () => {
    try {
      if (authStorage.getToken()) {
        await api.logout().catch(() => {});
      }
    } finally {
      authStorage.clear();
      setUser(null);
      setBranches([]);
      setAdminDashboard(null);
      setBranchDashboard(null);
      setAdminUsers([]);
      setApiError('');
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      authStorage.clear();
      setUser(null);
    });
  }, []);

  const refreshOperationalData = useCallback(async (currentUser, branchId, includeAllBranches) => {
    if (!currentUser) return;
    try {
      setApiError('');
      const invPromise = api.getInventory(branchId);
      const custPromise = api.getCustomers();

      if (currentUser.role === 'cashier') {
        const [invData, custData] = await Promise.all([invPromise, custPromise]);
        setInventory(invData);
        setCustomers(custData);
        return;
      }

      const [invData, custData, supData, ordData, reportData, branchDashData] = await Promise.all([
        invPromise,
        custPromise,
        api.getSuppliers(),
        api.getOrders(branchId),
        api.getSalesReport(currentUser.role === 'admin' && includeAllBranches ? '' : branchId),
        api.getBranchDashboard(branchId)
      ]);
      setInventory(invData);
      setCustomers(custData);
      setSuppliers(supData);
      setOrders(ordData);
      setSalesReport(reportData);
      setBranchDashboard(branchDashData);

      if (currentUser.role === 'admin') {
        const [adminDashData, usersData] = await Promise.all([
          api.getAdminDashboard(),
          api.getAdminUsers()
        ]);
        setAdminDashboard(adminDashData);
        setAdminUsers(usersData);
      }
    } catch (err) {
      setApiError(err.message);
    }
  }, []);

  const loadSessionWorkspace = useCallback(async (loggedUser) => {
    setLoading(true);
    try {
      const branchData = await api.getBranches();
      setBranches(branchData);
      const initialBranch = loggedUser.branchId || branchData[0]?.id || 1;
      setSelectedBranchId(initialBranch);
      const defaultTab = loggedUser.role === 'admin' ? 'admin' : loggedUser.role === 'manager' ? 'branch' : 'pos';
      setActiveTab(defaultTab);
      await refreshOperationalData(loggedUser, initialBranch, false);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  }, [refreshOperationalData]);

  useEffect(() => {
    async function bootstrap() {
      try {
        const healthData = await api.getHealth();
        setHealth(healthData);
      } catch {
        setHealth(null);
      }

      const token = authStorage.getToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const { user: me } = await api.getMe();
        setUser(me);
        await loadSessionWorkspace(me);
      } catch {
        authStorage.clear();
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    }
    bootstrap();
  }, [loadSessionWorkspace]);

  useEffect(() => {
    if (user && !loading && selectedBranchId) {
      refreshOperationalData(user, selectedBranchId, allBranchesReport);
    }
  }, [user, selectedBranchId, allBranchesReport, loading, refreshOperationalData]);

  async function handleLogin(credentials) {
    const { token, user: loggedUser } = await api.login(credentials);
    authStorage.setToken(token);
    setUser(loggedUser);
    await loadSessionWorkspace(loggedUser);
  }

  if (authChecking) {
    return <div className="login-shell"><div className="panel">Checking FreshMart session...</div></div>;
  }

  if (!user) {
    return <Login onLogin={handleLogin} health={health} />;
  }

  const allowedTabs = getAllowedTabs(user.role);
  const currentBranch = branches.find((b) => b.id === Number(selectedBranchId)) || branches[0];

  async function handleCheckout(payload) {
    const sale = await api.createSale(payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
    return sale;
  }

  async function handleAdjustStock(branchId, productId, payload) {
    await api.adjustInventory(branchId, productId, payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
  }

  async function handleCreateProduct(payload) {
    await api.createProduct(payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
  }

  async function handleCreateOrder(payload) {
    await api.createOrder(payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
  }

  async function handleReceiveOrder(orderId) {
    await api.receiveOrder(orderId);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
  }

  async function handleCreateCustomer(payload) {
    const created = await api.createCustomer(payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
    return created;
  }

  async function handleCreateUser(payload) {
    const created = await api.createAdminUser(payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
    return created;
  }

  async function handleToggleUser(id, payload) {
    await api.updateAdminUser(id, payload);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
  }

  async function handleDeleteUser(id) {
    await api.deleteAdminUser(id);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
  }

  async function handleCreateBranch(payload) {
    const created = await api.createBranch(payload);
    const updatedBranches = await api.getBranches();
    setBranches(updatedBranches);
    await refreshOperationalData(user, selectedBranchId, allBranchesReport);
    return created;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">FM</div>
          <div>
            <h1>FreshMart Kigali</h1>
            <span className="muted small">
              Signed in as <strong>{user.fullName}</strong> ({user.role.toUpperCase()})
            </span>
          </div>
        </div>

        <div className="topbar-controls">
          {user.role === 'admin' ? (
            <label className="branch-picker">
              <span className="small muted">Active Branch</span>
              <select
                className="input"
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(Number(e.target.value))}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="badge badge-ok">{currentBranch?.name || user.branchName}</span>
          )}

          <div className={`status-pill ${health ? 'online' : 'offline'}`}>
            <span className="dot" />
            {health ? `API Online (${health.storage})` : 'Connecting...'}
          </div>

          <button type="button" className="btn btn-sm btn-ghost" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </header>

      <nav className="nav-tabs">
        {allowedTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="main-content">
        {apiError && (
          <div className="alert alert-error">
            {apiError}
          </div>
        )}

        {loading ? (
          <div className="panel">Loading FreshMart Kigali workspace...</div>
        ) : (
          <>
            {activeTab === 'admin' && user.role === 'admin' && (
              <AdminDashboard
                dashboard={adminDashboard}
                branches={branches}
                users={adminUsers}
                onCreateUser={handleCreateUser}
                onToggleUser={handleToggleUser}
                onDeleteUser={handleDeleteUser}
                onCreateBranch={handleCreateBranch}
                onSelectBranch={(bId) => {
                  setSelectedBranchId(bId);
                  setActiveTab('branch');
                }}
              />
            )}
            {activeTab === 'branch' && user.role !== 'cashier' && (
              <BranchDashboard
                dashboard={branchDashboard}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'pos' && (
              <PosView
                branch={currentBranch}
                inventory={inventory}
                customers={customers}
                onCheckout={handleCheckout}
              />
            )}
            {activeTab === 'inventory' && user.role !== 'cashier' && (
              <InventoryView
                branch={currentBranch}
                inventory={inventory}
                suppliers={suppliers}
                onAdjustStock={handleAdjustStock}
                onCreateProduct={handleCreateProduct}
              />
            )}
            {activeTab === 'suppliers' && user.role !== 'cashier' && (
              <SuppliersView
                branch={currentBranch}
                suppliers={suppliers}
                inventory={inventory}
                orders={orders}
                onCreateOrder={handleCreateOrder}
                onReceiveOrder={handleReceiveOrder}
              />
            )}
            {activeTab === 'loyalty' && (
              <LoyaltyView
                customers={customers}
                onCreateCustomer={handleCreateCustomer}
              />
            )}
            {activeTab === 'reports' && user.role !== 'cashier' && (
              <ReportsView
                branch={currentBranch}
                report={salesReport}
                allBranchesView={user.role === 'admin' && allBranchesReport}
                onToggleScope={user.role === 'admin' ? setAllBranchesReport : null}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
