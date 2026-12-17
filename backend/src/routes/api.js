const express = require('express');
const bcrypt = require('bcryptjs');
const { authenticate, requireRole, resolveScopedBranchId, signToken } = require('../middleware/auth');

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function createApiRouter(store) {
  const router = express.Router();
  const requireAuth = authenticate(store);

  router.get('/health', asyncHandler(async (req, res) => {
    const health = await store.checkHealth();
    res.json({
      status: 'ok',
      service: 'freshmart-backend',
      ...health,
      timestamp: new Date().toISOString()
    });
  }));

  router.post('/auth/login', asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await store.findUserByEmail(email);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials or inactive account' });
    }
    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials or inactive account' });
    }
    const publicUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      branchId: user.branchId,
      branchName: user.branchName,
      branchCode: user.branchCode,
      isActive: user.isActive
    };
    const token = signToken(publicUser);
    res.json({ token, user: publicUser });
  }));

  router.post('/auth/logout', requireAuth, (req, res) => {
    res.json({ ok: true, message: 'Logged out successfully' });
  });

  router.get('/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.get('/branches', requireAuth, asyncHandler(async (req, res) => {
    const branches = await store.getBranches();
    if (req.user.role === 'admin') {
      return res.json(branches);
    }
    return res.json(branches.filter((b) => b.id === Number(req.user.branchId)));
  }));

  router.get('/branch/dashboard', requireAuth, asyncHandler(async (req, res) => {
    const branchId = resolveScopedBranchId(req, req.query.branchId) || 1;
    const dashboard = await store.getBranchDashboard(branchId, req.query.date);
    res.json(dashboard);
  }));

  // Administrator-only endpoints
  router.get('/admin/dashboard', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const dashboard = await store.getAdminDashboard(req.query.date);
    res.json(dashboard);
  }));

  router.get('/admin/branches', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const branches = await store.getBranches();
    res.json(branches);
  }));

  router.post('/admin/branches', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const branch = await store.createBranch(req.body || {});
    res.status(201).json(branch);
  }));

  router.get('/admin/users', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const users = await store.listUsers();
    res.json(users);
  }));

  router.post('/admin/users', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const created = await store.createUser(req.body || {});
    res.status(201).json(created);
  }));

  router.put('/admin/users/:id', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const updated = await store.updateUser(req.params.id, req.body || {});
    res.json(updated);
  }));

  router.patch('/admin/users/:id', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const updated = await store.updateUser(req.params.id, req.body || {});
    res.json(updated);
  }));

  router.delete('/admin/users/:id', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    if (Number(req.params.id) === Number(req.user.id)) {
      return res.status(400).json({ error: 'Cannot delete your own active administrator account' });
    }
    const deleted = await store.deleteUser(req.params.id);
    res.json({ deleted });
  }));

  router.get('/admin/reports', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    const report = await store.getSalesReport({
      branchId: req.query.branchId,
      date: req.query.date
    });
    res.json(report);
  }));

  // Branch-scoped operational endpoints
  router.get('/inventory', requireAuth, asyncHandler(async (req, res) => {
    const branchId = resolveScopedBranchId(req, req.query.branchId) || 1;
    const items = await store.getInventory(branchId);
    res.json(items);
  }));

  router.post('/products', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const { sku, name, category, unitPrice, reorderLevel, supplierId, initialStock } = req.body || {};
    if (!sku || !name || !category || unitPrice === undefined) {
      return res.status(400).json({ error: 'sku, name, category, and unitPrice are required' });
    }
    const product = await store.createProduct({
      sku: String(sku).trim(),
      name: String(name).trim(),
      category: String(category).trim(),
      unitPrice,
      reorderLevel,
      supplierId,
      initialStock
    });
    res.status(201).json(product);
  }));

  router.patch('/inventory/:branchId/:productId', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const branchId = resolveScopedBranchId(req, req.params.branchId);
    const { quantityDelta, quantity } = req.body || {};
    const updated = await store.adjustInventory(branchId, req.params.productId, quantityDelta, quantity);
    res.json(updated);
  }));

  router.get('/customers', requireAuth, asyncHandler(async (req, res) => {
    const customers = await store.getCustomers(req.query.search || '');
    res.json(customers);
  }));

  router.post('/customers', requireAuth, asyncHandler(async (req, res) => {
    const { fullName, phone } = req.body || {};
    if (!fullName || !phone) {
      return res.status(400).json({ error: 'fullName and phone are required' });
    }
    const customer = await store.createCustomer({
      fullName: String(fullName).trim(),
      phone: String(phone).trim()
    });
    res.status(201).json(customer);
  }));

  router.get('/suppliers', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const suppliers = await store.getSuppliers();
    res.json(suppliers);
  }));

  router.get('/orders', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const branchId = resolveScopedBranchId(req, req.query.branchId);
    const orders = await store.getPurchaseOrders(branchId);
    res.json(orders);
  }));

  router.post('/orders', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const body = req.body || {};
    const branchId = resolveScopedBranchId(req, body.branchId);
    const { supplierId, productId, quantity, unitCost } = body;
    if (!branchId || !supplierId || !productId || !quantity || unitCost === undefined) {
      return res.status(400).json({ error: 'branchId, supplierId, productId, quantity, and unitCost are required' });
    }
    const order = await store.createPurchaseOrder({ branchId, supplierId, productId, quantity, unitCost });
    res.status(201).json(order);
  }));

  router.patch('/orders/:id/receive', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const expectedBranchId = req.user.role === 'admin' ? null : req.user.branchId;
    const order = await store.receivePurchaseOrder(req.params.id, expectedBranchId);
    res.json(order);
  }));

  router.get('/sales', requireAuth, requireRole('admin', 'manager'), asyncHandler(async (req, res) => {
    const branchId = resolveScopedBranchId(req, req.query.branchId);
    const report = await store.getSalesReport({
      branchId,
      date: req.query.date
    });
    res.json(report);
  }));

  router.post('/sales', requireAuth, asyncHandler(async (req, res) => {
    const body = req.body || {};
    const branchId = resolveScopedBranchId(req, body.branchId);
    const sale = await store.createSale({
      ...body,
      branchId,
      cashierName: body.cashierName || req.user.fullName
    });
    res.status(201).json(sale);
  }));

  return router;
}

module.exports = { createApiRouter };
