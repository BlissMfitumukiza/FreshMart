import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import PosView from './components/PosView';
import InventoryView from './components/InventoryView';
import SuppliersView from './components/SuppliersView';
import LoyaltyView from './components/LoyaltyView';
import ReportsView from './components/ReportsView';

const TABS = [
  { id: 'pos', label: 'Point of Sale' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'suppliers', label: 'Supplier Orders' },
  { id: 'loyalty', label: 'Loyalty' },
  { id: 'reports', label: 'Daily Reports' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('pos');
  const [health, setHealth] = useState(null);
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(1);
  const [inventory, setInventory] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [salesReport, setSalesReport] = useState(null);
  const [allBranchesReport, setAllBranchesReport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const refreshData = useCallback(async (branchId, includeAllBranches) => {
    try {
      setApiError('');
      const [invData, custData, ordData, reportData] = await Promise.all([
        api.getInventory(branchId),
        api.getCustomers(),
        api.getOrders(branchId),
        api.getSalesReport(includeAllBranches ? '' : branchId)
      ]);
      setInventory(invData);
      setCustomers(custData);
      setOrders(ordData);
      setSalesReport(reportData);
    } catch (err) {
      setApiError(err.message);
    }
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        const [healthData, branchData, supplierData] = await Promise.all([
          api.getHealth(),
          api.getBranches(),
          api.getSuppliers()
        ]);
        setHealth(healthData);
        setBranches(branchData);
        setSuppliers(supplierData);
        const initialBranch = branchData[0]?.id || 1;
        setSelectedBranchId(initialBranch);
        await refreshData(initialBranch, false);
      } catch (err) {
        setApiError(err.message);
      } finally {
        setLoading(false);
      }
    }
    bootstrap();
  }, [refreshData]);

  useEffect(() => {
    if (!loading && selectedBranchId) {
      refreshData(selectedBranchId, allBranchesReport);
    }
  }, [selectedBranchId, allBranchesReport, loading, refreshData]);

  const currentBranch = branches.find((b) => b.id === Number(selectedBranchId)) || branches[0];

  async function handleCheckout(payload) {
    const sale = await api.createSale(payload);
    await refreshData(selectedBranchId, allBranchesReport);
    return sale;
  }

  async function handleAdjustStock(branchId, productId, payload) {
    await api.adjustInventory(branchId, productId, payload);
    await refreshData(selectedBranchId, allBranchesReport);
  }

  async function handleCreateProduct(payload) {
    await api.createProduct(payload);
    await refreshData(selectedBranchId, allBranchesReport);
  }

  async function handleCreateOrder(payload) {
    await api.createOrder(payload);
    await refreshData(selectedBranchId, allBranchesReport);
  }

  async function handleReceiveOrder(orderId) {
    await api.receiveOrder(orderId);
    await refreshData(selectedBranchId, allBranchesReport);
  }

  async function handleCreateCustomer(payload) {
    const created = await api.createCustomer(payload);
    await refreshData(selectedBranchId, allBranchesReport);
    return created;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">FM</div>
          <div>
            <h1>FreshMart Kigali</h1>
            <span className="muted small">Supermarket Management System</span>
          </div>
        </div>

        <div className="topbar-controls">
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

          <div className={`status-pill ${health ? 'online' : 'offline'}`}>
            <span className="dot" />
            {health ? `API Online (${health.storage})` : 'Connecting...'}
          </div>
        </div>
      </header>

      <nav className="nav-tabs">
        {TABS.map((tab) => (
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
            Backend connection issue: {apiError}
          </div>
        )}

        {loading ? (
          <div className="panel">Loading FreshMart Kigali workspace...</div>
        ) : (
          <>
            {activeTab === 'pos' && (
              <PosView
                branch={currentBranch}
                inventory={inventory}
                customers={customers}
                onCheckout={handleCheckout}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryView
                branch={currentBranch}
                inventory={inventory}
                suppliers={suppliers}
                onAdjustStock={handleAdjustStock}
                onCreateProduct={handleCreateProduct}
              />
            )}
            {activeTab === 'suppliers' && (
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
            {activeTab === 'reports' && (
              <ReportsView
                branch={currentBranch}
                report={salesReport}
                allBranchesView={allBranchesReport}
                onToggleScope={setAllBranchesReport}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
