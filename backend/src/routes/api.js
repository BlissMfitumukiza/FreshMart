const express = require('express');

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function createApiRouter(store) {
  const router = express.Router();

  router.get('/health', asyncHandler(async (req, res) => {
    const health = await store.checkHealth();
    res.json({
      status: 'ok',
      service: 'freshmart-backend',
      ...health,
      timestamp: new Date().toISOString()
    });
  }));

  router.get('/branches', asyncHandler(async (req, res) => {
    const branches = await store.getBranches();
    res.json(branches);
  }));

  router.get('/inventory', asyncHandler(async (req, res) => {
    const items = await store.getInventory(req.query.branchId || 1);
    res.json(items);
  }));

  router.post('/products', asyncHandler(async (req, res) => {
    const { sku, name, category, unitPrice, reorderLevel, supplierId, initialStock } = req.body;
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

  router.patch('/inventory/:branchId/:productId', asyncHandler(async (req, res) => {
    const { quantityDelta, quantity } = req.body;
    const updated = await store.adjustInventory(req.params.branchId, req.params.productId, quantityDelta, quantity);
    res.json(updated);
  }));

  router.get('/customers', asyncHandler(async (req, res) => {
    const customers = await store.getCustomers(req.query.search || '');
    res.json(customers);
  }));

  router.post('/customers', asyncHandler(async (req, res) => {
    const { fullName, phone } = req.body;
    if (!fullName || !phone) {
      return res.status(400).json({ error: 'fullName and phone are required' });
    }
    const customer = await store.createCustomer({
      fullName: String(fullName).trim(),
      phone: String(phone).trim()
    });
    res.status(201).json(customer);
  }));

  router.get('/suppliers', asyncHandler(async (req, res) => {
    const suppliers = await store.getSuppliers();
    res.json(suppliers);
  }));

  router.get('/orders', asyncHandler(async (req, res) => {
    const orders = await store.getPurchaseOrders(req.query.branchId);
    res.json(orders);
  }));

  router.post('/orders', asyncHandler(async (req, res) => {
    const { branchId, supplierId, productId, quantity, unitCost } = req.body;
    if (!branchId || !supplierId || !productId || !quantity || unitCost === undefined) {
      return res.status(400).json({ error: 'branchId, supplierId, productId, quantity, and unitCost are required' });
    }
    const order = await store.createPurchaseOrder({ branchId, supplierId, productId, quantity, unitCost });
    res.status(201).json(order);
  }));

  router.patch('/orders/:id/receive', asyncHandler(async (req, res) => {
    const order = await store.receivePurchaseOrder(req.params.id);
    res.json(order);
  }));

  router.get('/sales', asyncHandler(async (req, res) => {
    const report = await store.getSalesReport({
      branchId: req.query.branchId,
      date: req.query.date
    });
    res.json(report);
  }));

  router.post('/sales', asyncHandler(async (req, res) => {
    const sale = await store.createSale(req.body);
    res.status(201).json(sale);
  }));

  return router;
}

module.exports = { createApiRouter };
