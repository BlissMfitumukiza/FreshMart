const bcrypt = require('bcryptjs');

function computeTier(points) {
  if (points >= 1000) return 'Gold';
  if (points >= 300) return 'Silver';
  return 'Bronze';
}

function summarizePayments(salesList) {
  const map = new Map();
  for (const s of salesList) {
    const method = s.paymentMethod || 'Cash';
    const current = map.get(method) || { method, count: 0, amount: 0 };
    current.count += 1;
    current.amount += Number(s.totalAmount || 0);
    map.set(method, current);
  }
  return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
}

function createMemoryStore() {
  const branches = [
    { id: 1, code: 'KGL-HT', name: 'FreshMart Kigali Heights', location: 'KG 7 Ave, Kimihurura, Kigali', phone: '+250 788 100 101' },
    { id: 2, code: 'KGL-KM', name: 'FreshMart Kimironko', location: 'KG 11 Ave, Kimironko, Kigali', phone: '+250 788 100 102' },
    { id: 3, code: 'KGL-NY', name: 'FreshMart Nyabugogo', location: 'KN 1 Rd, Nyabugogo, Kigali', phone: '+250 788 100 103' }
  ];

  const users = [
    {
      id: 1,
      fullName: 'FreshMart System Admin',
      email: 'admin@freshmart.rw',
      passwordHash: '$2a$10$pgijB7bitLrffQd4DRcMV.4z9U.PSLcNg1a2VbHTO2UKkMulcPe0K',
      role: 'admin',
      branchId: null,
      isActive: true
    },
    {
      id: 2,
      fullName: 'Aline Mukamana (Kigali Heights)',
      email: 'kigaliheights@freshmart.rw',
      passwordHash: '$2a$10$pO7dqysxqBLhs1APfDUxe.nNIaoD/KKia4LXNeRV1iF/e.REj4wBi',
      role: 'manager',
      branchId: 1,
      isActive: true
    },
    {
      id: 3,
      fullName: 'David Kayitare (Kimironko)',
      email: 'kimironko@freshmart.rw',
      passwordHash: '$2a$10$pO7dqysxqBLhs1APfDUxe.nNIaoD/KKia4LXNeRV1iF/e.REj4wBi',
      role: 'manager',
      branchId: 2,
      isActive: true
    },
    {
      id: 4,
      fullName: 'Sandrine Uwimana (Nyabugogo)',
      email: 'nyabugogo@freshmart.rw',
      passwordHash: '$2a$10$pO7dqysxqBLhs1APfDUxe.nNIaoD/KKia4LXNeRV1iF/e.REj4wBi',
      role: 'manager',
      branchId: 3,
      isActive: true
    },
    {
      id: 5,
      fullName: 'Jean Claude (Cashier Heights)',
      email: 'cashier.ht@freshmart.rw',
      passwordHash: '$2a$10$zjjmmoQR552.cyPJsSmryOgXnYD5nNNlDB9kVXC5XA6qh7Coau2n2',
      role: 'cashier',
      branchId: 1,
      isActive: true
    }
  ];

  const suppliers = [
    { id: 1, name: 'Inyange Industries', contactPerson: 'Jean Bosco Mugisha', phone: '+250 788 201 001', email: 'orders@inyange.rw', category: 'Dairy & Beverages' },
    { id: 2, name: 'Rwanda Mountain Tea', contactPerson: 'Diane Uwimana', phone: '+250 788 202 002', email: 'supply@rmtea.rw', category: 'Beverages' },
    { id: 3, name: 'Kigali Fresh Farms', contactPerson: 'Patrick Habimana', phone: '+250 788 203 003', email: 'sales@kigalifresh.rw', category: 'Fresh Produce' },
    { id: 4, name: 'Bakhresa Grain Milling Rwanda', contactPerson: 'Amina Mukamana', phone: '+250 788 204 004', email: 'orders@bakhresa.rw', category: 'Pantry & Grains' },
    { id: 5, name: 'Sulfo Rwanda Industries', contactPerson: 'Eric Ndayisaba', phone: '+250 788 205 005', email: 'trade@sulfo.rw', category: 'Household & Care' }
  ];

  const products = [
    { id: 1, sku: 'FM-1001', name: 'Inyange Fresh Milk 1L', category: 'Dairy & Beverages', unitPrice: 1500, reorderLevel: 20, supplierId: 1 },
    { id: 2, sku: 'FM-1002', name: 'Inyange Drinking Water 500ml', category: 'Dairy & Beverages', unitPrice: 500, reorderLevel: 40, supplierId: 1 },
    { id: 3, sku: 'FM-1003', name: 'Rwanda Mountain Black Tea 250g', category: 'Beverages', unitPrice: 2200, reorderLevel: 15, supplierId: 2 },
    { id: 4, sku: 'FM-1004', name: 'Kigali Organic Avocados (1kg)', category: 'Fresh Produce', unitPrice: 1800, reorderLevel: 15, supplierId: 3 },
    { id: 5, sku: 'FM-1005', name: 'Fresh Tomatoes (1kg)', category: 'Fresh Produce', unitPrice: 1200, reorderLevel: 20, supplierId: 3 },
    { id: 6, sku: 'FM-1006', name: 'Azam Wheat Flour 2kg', category: 'Pantry & Grains', unitPrice: 3400, reorderLevel: 15, supplierId: 4 },
    { id: 7, sku: 'FM-1007', name: 'Basmati Rice 5kg', category: 'Pantry & Grains', unitPrice: 9500, reorderLevel: 10, supplierId: 4 },
    { id: 8, sku: 'FM-1008', name: 'Sulfo Cooking Oil 2L', category: 'Household & Care', unitPrice: 6800, reorderLevel: 12, supplierId: 5 },
    { id: 9, sku: 'FM-1009', name: 'Fresh Wholemeal Bread', category: 'Bakery', unitPrice: 1600, reorderLevel: 15, supplierId: 4 },
    { id: 10, sku: 'FM-1010', name: 'Inyange Mango Juice 1L', category: 'Dairy & Beverages', unitPrice: 2400, reorderLevel: 20, supplierId: 1 }
  ];

  const inventory = [];
  for (const b of branches) {
    for (const p of products) {
      let quantity = 30 + ((b.id * 7 + p.id * 3) % 25);
      if (p.sku === 'FM-1001' || p.sku === 'FM-1002') quantity = 65 - b.id * 5;
      if (p.sku === 'FM-1007' && b.code === 'KGL-KM') quantity = 7;
      if (p.sku === 'FM-1008' && b.code === 'KGL-NY') quantity = 9;
      inventory.push({ branchId: b.id, productId: p.id, quantity });
    }
  }

  const customers = [
    { id: 1, loyaltyCode: 'FM-LOY-001', fullName: 'Claudine Uwase', phone: '+250 788 310 111', points: 420, tier: 'Silver' },
    { id: 2, loyaltyCode: 'FM-LOY-002', fullName: 'Emmanuel Nshimiyimana', phone: '+250 788 310 222', points: 1150, tier: 'Gold' },
    { id: 3, loyaltyCode: 'FM-LOY-003', fullName: 'Grace Ingabire', phone: '+250 788 310 333', points: 95, tier: 'Bronze' },
    { id: 4, loyaltyCode: 'FM-LOY-004', fullName: 'Olivier Karekezi', phone: '+250 788 310 444', points: 680, tier: 'Silver' }
  ];

  const purchaseOrders = [
    {
      id: 1,
      poNumber: 'PO-2026-001',
      branchId: 2,
      supplierId: 4,
      productId: 7,
      quantity: 40,
      unitCost: 7800,
      totalCost: 312000,
      status: 'PENDING',
      orderedAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
      receivedAt: null
    },
    {
      id: 2,
      poNumber: 'PO-2026-002',
      branchId: 1,
      supplierId: 1,
      productId: 1,
      quantity: 50,
      unitCost: 1200,
      totalCost: 60000,
      status: 'RECEIVED',
      orderedAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
      receivedAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString()
    }
  ];

  const sales = [
    {
      id: 1,
      receiptNumber: 'RCP-2026-0001',
      branchId: 1,
      customerId: 1,
      cashierName: 'Aline M.',
      paymentMethod: 'Mobile Money',
      subtotal: 13000,
      discount: 0,
      totalAmount: 13000,
      pointsEarned: 26,
      pointsRedeemed: 0,
      createdAt: new Date().toISOString(),
      items: [
        { productId: 1, productName: 'Inyange Fresh Milk 1L', quantity: 2, unitPrice: 1500, lineTotal: 3000 },
        { productId: 7, productName: 'Basmati Rice 5kg', quantity: 1, unitPrice: 9500, lineTotal: 9500 },
        { productId: 2, productName: 'Inyange Drinking Water 500ml', quantity: 1, unitPrice: 500, lineTotal: 500 }
      ]
    },
    {
      id: 2,
      receiptNumber: 'RCP-2026-0002',
      branchId: 2,
      customerId: 2,
      cashierName: 'David K.',
      paymentMethod: 'Card',
      subtotal: 13600,
      discount: 1000,
      totalAmount: 12600,
      pointsEarned: 25,
      pointsRedeemed: 100,
      createdAt: new Date().toISOString(),
      items: [
        { productId: 8, productName: 'Sulfo Cooking Oil 2L', quantity: 2, unitPrice: 6800, lineTotal: 13600 }
      ]
    },
    {
      id: 3,
      receiptNumber: 'RCP-2026-0003',
      branchId: 3,
      customerId: 4,
      cashierName: 'Sandrine U.',
      paymentMethod: 'Cash',
      subtotal: 8800,
      discount: 0,
      totalAmount: 8800,
      pointsEarned: 17,
      pointsRedeemed: 0,
      createdAt: new Date().toISOString(),
      items: [
        { productId: 3, productName: 'Rwanda Mountain Black Tea 250g', quantity: 4, unitPrice: 2200, lineTotal: 8800 }
      ]
    }
  ];

  let nextBranchId = branches.length + 1;
  let nextUserId = users.length + 1;
  let nextProductId = products.length + 1;
  let nextCustomerId = customers.length + 1;
  let nextPoId = purchaseOrders.length + 1;
  let nextSaleId = sales.length + 1;

  function toPublicUser(user) {
    const branch = user.branchId ? branches.find((b) => b.id === user.branchId) : null;
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      branchId: user.branchId,
      branchName: branch ? branch.name : 'All Branches (HQ)',
      branchCode: branch ? branch.code : 'HQ',
      isActive: user.isActive
    };
  }

  return {
    mode: 'memory',

    async checkHealth() {
      return { ok: true, storage: 'memory' };
    },

    async findUserByEmail(email) {
      const target = String(email || '').trim().toLowerCase();
      const user = users.find((u) => u.email.toLowerCase() === target);
      return user ? { ...user, ...toPublicUser(user) } : null;
    },

    async findUserById(id) {
      const user = users.find((u) => u.id === Number(id));
      return user ? toPublicUser(user) : null;
    },

    async listUsers() {
      return users.map(toPublicUser);
    },

    async createUser({ fullName, email, password, role, branchId = null }) {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      if (!fullName || !normalizedEmail || !password || !role) {
        const err = new Error('fullName, email, password, and role are required');
        err.statusCode = 400;
        throw err;
      }
      if (!['admin', 'manager', 'cashier'].includes(role)) {
        const err = new Error('Role must be admin, manager, or cashier');
        err.statusCode = 400;
        throw err;
      }
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        const err = new Error('Email address is already registered');
        err.statusCode = 409;
        throw err;
      }
      const resolvedBranchId = role === 'admin' ? null : Number(branchId);
      if (role !== 'admin' && !branches.some((b) => b.id === resolvedBranchId)) {
        const err = new Error('Valid branchId is required for manager or cashier accounts');
        err.statusCode = 400;
        throw err;
      }
      const passwordHash = await bcrypt.hash(String(password), 10);
      const user = {
        id: nextUserId++,
        fullName: String(fullName).trim(),
        email: normalizedEmail,
        passwordHash,
        role,
        branchId: resolvedBranchId,
        isActive: true
      };
      users.push(user);
      return toPublicUser(user);
    },

    async updateUser(id, { fullName, role, branchId, isActive, password }) {
      const user = users.find((u) => u.id === Number(id));
      if (!user) {
        const err = new Error('User not found');
        err.statusCode = 404;
        throw err;
      }
      const nextRole = role || user.role;
      if (!['admin', 'manager', 'cashier'].includes(nextRole)) {
        const err = new Error('Invalid role');
        err.statusCode = 400;
        throw err;
      }
      const nextBranchId = nextRole === 'admin' ? null : (branchId !== undefined ? Number(branchId) : user.branchId);
      if (nextRole !== 'admin' && !branches.some((b) => b.id === nextBranchId)) {
        const err = new Error('Valid branchId is required for non-admin users');
        err.statusCode = 400;
        throw err;
      }
      if (fullName !== undefined) user.fullName = String(fullName).trim();
      user.role = nextRole;
      user.branchId = nextBranchId;
      if (isActive !== undefined) user.isActive = Boolean(isActive);
      if (password) user.passwordHash = await bcrypt.hash(String(password), 10);
      return toPublicUser(user);
    },

    async deleteUser(id) {
      const idx = users.findIndex((u) => u.id === Number(id));
      if (idx === -1) {
        const err = new Error('User not found');
        err.statusCode = 404;
        throw err;
      }
      const [removed] = users.splice(idx, 1);
      return toPublicUser(removed);
    },

    async getBranches() {
      return branches.map((b) => ({ ...b }));
    },

    async createBranch({ code, name, location, phone }) {
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode || !name || !location || !phone) {
        const err = new Error('code, name, location, and phone are required');
        err.statusCode = 400;
        throw err;
      }
      if (branches.some((b) => b.code.toUpperCase() === cleanCode)) {
        const err = new Error('Branch code already exists');
        err.statusCode = 409;
        throw err;
      }
      const branch = {
        id: nextBranchId++,
        code: cleanCode,
        name: String(name).trim(),
        location: String(location).trim(),
        phone: String(phone).trim()
      };
      branches.push(branch);
      for (const p of products) {
        inventory.push({ branchId: branch.id, productId: p.id, quantity: 20 });
      }
      return { ...branch };
    },

    async getInventory(branchId) {
      const targetBranchId = Number(branchId || 1);
      return products.map((p) => {
        const inv = inventory.find((i) => i.branchId === targetBranchId && i.productId === p.id);
        const supplier = suppliers.find((s) => s.id === p.supplierId);
        const quantity = inv ? inv.quantity : 0;
        return {
          ...p,
          branchId: targetBranchId,
          quantity,
          lowStock: quantity <= p.reorderLevel,
          supplierName: supplier ? supplier.name : 'Unassigned'
        };
      });
    },

    async createProduct({ sku, name, category, unitPrice, reorderLevel = 15, supplierId = null, initialStock = 25 }) {
      if (products.some((p) => p.sku.toLowerCase() === sku.toLowerCase())) {
        const err = new Error('Product SKU already exists');
        err.statusCode = 409;
        throw err;
      }
      const product = {
        id: nextProductId++,
        sku,
        name,
        category,
        unitPrice: Number(unitPrice),
        reorderLevel: Number(reorderLevel),
        supplierId: supplierId ? Number(supplierId) : null
      };
      products.push(product);
      for (const b of branches) {
        inventory.push({ branchId: b.id, productId: product.id, quantity: Number(initialStock) });
      }
      return product;
    },

    async adjustInventory(branchId, productId, quantityDelta, absoluteQuantity) {
      const bId = Number(branchId);
      const pId = Number(productId);
      const inv = inventory.find((i) => i.branchId === bId && i.productId === pId);
      const product = products.find((p) => p.id === pId);
      if (!inv || !product) {
        const err = new Error('Branch inventory record not found');
        err.statusCode = 404;
        throw err;
      }
      const nextQty = absoluteQuantity !== undefined ? Number(absoluteQuantity) : inv.quantity + Number(quantityDelta || 0);
      if (nextQty < 0 || Number.isNaN(nextQty)) {
        const err = new Error('Inventory quantity cannot be negative');
        err.statusCode = 400;
        throw err;
      }
      inv.quantity = nextQty;
      return {
        ...product,
        branchId: bId,
        quantity: inv.quantity,
        lowStock: inv.quantity <= product.reorderLevel
      };
    },

    async getCustomers(search = '') {
      const q = search.trim().toLowerCase();
      return customers
        .filter((c) => !q || c.fullName.toLowerCase().includes(q) || c.loyaltyCode.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q))
        .map((c) => ({ ...c }));
    },

    async createCustomer({ fullName, phone }) {
      if (customers.some((c) => c.phone === phone)) {
        const err = new Error('Phone number already registered for loyalty');
        err.statusCode = 409;
        throw err;
      }
      const id = nextCustomerId++;
      const customer = {
        id,
        loyaltyCode: `FM-LOY-${String(id).padStart(3, '0')}`,
        fullName,
        phone,
        points: 50,
        tier: 'Bronze'
      };
      customers.push(customer);
      return { ...customer };
    },

    async getSuppliers() {
      return suppliers.map((s) => ({ ...s }));
    },

    async getPurchaseOrders(branchId) {
      return purchaseOrders
        .filter((po) => !branchId || po.branchId === Number(branchId))
        .map((po) => {
          const branch = branches.find((b) => b.id === po.branchId);
          const supplier = suppliers.find((s) => s.id === po.supplierId);
          const product = products.find((p) => p.id === po.productId);
          return {
            ...po,
            branchName: branch ? branch.name : '',
            supplierName: supplier ? supplier.name : '',
            productName: product ? product.name : '',
            sku: product ? product.sku : ''
          };
        })
        .sort((a, b) => b.id - a.id);
    },

    async createPurchaseOrder({ branchId, supplierId, productId, quantity, unitCost }) {
      const bId = Number(branchId);
      const sId = Number(supplierId);
      const pId = Number(productId);
      const qty = Number(quantity);
      const cost = Number(unitCost);
      if (!branches.some((b) => b.id === bId) || !suppliers.some((s) => s.id === sId) || !products.some((p) => p.id === pId)) {
        const err = new Error('Invalid branch, supplier, or product');
        err.statusCode = 400;
        throw err;
      }
      if (qty <= 0 || cost < 0) {
        const err = new Error('Invalid quantity or unit cost');
        err.statusCode = 400;
        throw err;
      }
      const id = nextPoId++;
      const po = {
        id,
        poNumber: `PO-2026-${String(id).padStart(3, '0')}`,
        branchId: bId,
        supplierId: sId,
        productId: pId,
        quantity: qty,
        unitCost: cost,
        totalCost: qty * cost,
        status: 'PENDING',
        orderedAt: new Date().toISOString(),
        receivedAt: null
      };
      purchaseOrders.push(po);
      return po;
    },

    async receivePurchaseOrder(poId, expectedBranchId = null) {
      const po = purchaseOrders.find((p) => p.id === Number(poId));
      if (!po) {
        const err = new Error('Purchase order not found');
        err.statusCode = 404;
        throw err;
      }
      if (expectedBranchId && po.branchId !== Number(expectedBranchId)) {
        const err = new Error('Forbidden: purchase order belongs to another branch');
        err.statusCode = 403;
        throw err;
      }
      if (po.status === 'RECEIVED') {
        const err = new Error('Purchase order already received');
        err.statusCode = 409;
        throw err;
      }
      po.status = 'RECEIVED';
      po.receivedAt = new Date().toISOString();
      const inv = inventory.find((i) => i.branchId === po.branchId && i.productId === po.productId);
      if (inv) {
        inv.quantity += po.quantity;
      }
      return { ...po };
    },

    async createSale({ branchId, customerId = null, cashierName = 'Cashier 1', paymentMethod = 'Cash', items, redeemPoints = 0 }) {
      const bId = Number(branchId);
      if (!branches.some((b) => b.id === bId)) {
        const err = new Error('Branch not found');
        err.statusCode = 400;
        throw err;
      }
      if (!Array.isArray(items) || items.length === 0) {
        const err = new Error('Cart must contain at least one item');
        err.statusCode = 400;
        throw err;
      }

      const resolvedItems = [];
      let subtotal = 0;
      for (const item of items) {
        const qty = Number(item.quantity);
        const product = products.find((p) => p.id === Number(item.productId));
        const inv = inventory.find((i) => i.branchId === bId && i.productId === Number(item.productId));
        if (!product || !inv || qty <= 0) {
          const err = new Error('Invalid product or quantity in cart');
          err.statusCode = 400;
          throw err;
        }
        if (inv.quantity < qty) {
          const err = new Error(`Insufficient stock for ${product.name}`);
          err.statusCode = 409;
          throw err;
        }
        const lineTotal = product.unitPrice * qty;
        subtotal += lineTotal;
        resolvedItems.push({
          productId: product.id,
          productName: product.name,
          quantity: qty,
          unitPrice: product.unitPrice,
          lineTotal
        });
      }

      let customer = null;
      let pointsRedeemed = 0;
      let discount = 0;
      if (customerId) {
        customer = customers.find((c) => c.id === Number(customerId));
        if (!customer) {
          const err = new Error('Loyalty customer not found');
          err.statusCode = 404;
          throw err;
        }
        const requestedRedeem = Math.max(0, Number(redeemPoints || 0));
        if (requestedRedeem > customer.points) {
          const err = new Error('Insufficient loyalty points');
          err.statusCode = 400;
          throw err;
        }
        const maxDiscountPoints = Math.floor(subtotal / 10);
        pointsRedeemed = Math.min(requestedRedeem, maxDiscountPoints);
        discount = pointsRedeemed * 10;
      }

      const totalAmount = Math.max(0, subtotal - discount);
      const pointsEarned = customer ? Math.floor(totalAmount / 500) : 0;

      for (const item of resolvedItems) {
        const inv = inventory.find((i) => i.branchId === bId && i.productId === item.productId);
        inv.quantity -= item.quantity;
      }
      if (customer) {
        customer.points = customer.points - pointsRedeemed + pointsEarned;
        customer.tier = computeTier(customer.points);
      }

      const id = nextSaleId++;
      const sale = {
        id,
        receiptNumber: `RCP-2026-${String(id).padStart(4, '0')}`,
        branchId: bId,
        customerId: customer ? customer.id : null,
        cashierName,
        paymentMethod,
        subtotal,
        discount,
        totalAmount,
        pointsEarned,
        pointsRedeemed,
        createdAt: new Date().toISOString(),
        items: resolvedItems
      };
      sales.push(sale);
      return { ...sale, customer: customer ? { ...customer } : null };
    },

    async getSalesReport({ branchId, date } = {}) {
      const targetDate = date || new Date().toISOString().slice(0, 10);
      const filtered = sales.filter((s) => {
        const sameBranch = !branchId || s.branchId === Number(branchId);
        const sameDate = s.createdAt.slice(0, 10) === targetDate;
        return sameBranch && sameDate;
      });

      const totalRevenue = filtered.reduce((sum, s) => sum + s.totalAmount, 0);
      const totalDiscounts = filtered.reduce((sum, s) => sum + s.discount, 0);
      const transactionCount = filtered.length;
      const averageBasket = transactionCount > 0 ? Math.round(totalRevenue / transactionCount) : 0;

      const productTotals = new Map();
      for (const sale of filtered) {
        for (const item of sale.items) {
          const existing = productTotals.get(item.productId) || {
            productId: item.productId,
            productName: item.productName,
            unitsSold: 0,
            revenue: 0
          };
          existing.unitsSold += item.quantity;
          existing.revenue += item.lineTotal;
          productTotals.set(item.productId, existing);
        }
      }

      const topProducts = Array.from(productTotals.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      const branchBreakdown = branches.map((b) => {
        const branchSales = sales.filter((s) => s.branchId === b.id && s.createdAt.slice(0, 10) === targetDate);
        return {
          branchId: b.id,
          branchCode: b.code,
          branchName: b.name,
          transactions: branchSales.length,
          revenue: branchSales.reduce((sum, s) => sum + s.totalAmount, 0)
        };
      });

      return {
        date: targetDate,
        summary: {
          totalRevenue,
          totalDiscounts,
          transactionCount,
          averageBasket
        },
        topProducts,
        paymentBreakdown: summarizePayments(filtered),
        branchBreakdown,
        recentSales: filtered
          .slice()
          .sort((a, b) => b.id - a.id)
          .map((s) => {
            const branch = branches.find((b) => b.id === s.branchId);
            const customer = s.customerId ? customers.find((c) => c.id === s.customerId) : null;
            return {
              ...s,
              branchName: branch ? branch.name : '',
              customerName: customer ? customer.fullName : 'Walk-in Customer'
            };
          })
      };
    },

    async getBranchDashboard(branchId, date) {
      const bId = Number(branchId);
      const branch = branches.find((b) => b.id === bId);
      if (!branch) {
        const err = new Error('Branch not found');
        err.statusCode = 404;
        throw err;
      }
      const [report, branchInv, branchOrders] = await Promise.all([
        this.getSalesReport({ branchId: bId, date }),
        this.getInventory(bId),
        this.getPurchaseOrders(bId)
      ]);
      const lowStockItems = branchInv.filter((i) => i.lowStock);
      const pendingOrdersCount = branchOrders.filter((o) => o.status === 'PENDING').length;

      return {
        branch,
        date: report.date,
        summary: {
          ...report.summary,
          totalProducts: branchInv.length,
          lowStockCount: lowStockItems.length,
          pendingOrdersCount
        },
        topProducts: report.topProducts,
        paymentBreakdown: report.paymentBreakdown,
        lowStockItems,
        recentSales: report.recentSales.slice(0, 8)
      };
    },

    async getAdminDashboard(date) {
      const report = await this.getSalesReport({ date });
      const lowStockAlerts = [];
      for (const b of branches) {
        const inv = await this.getInventory(b.id);
        for (const item of inv) {
          if (item.lowStock) {
            lowStockAlerts.push({ ...item, branchName: b.name, branchCode: b.code });
          }
        }
      }
      const pendingOrdersCount = purchaseOrders.filter((o) => o.status === 'PENDING').length;
      const activeUsersCount = users.filter((u) => u.isActive).length;

      return {
        date: report.date,
        summary: {
          ...report.summary,
          totalBranches: branches.length,
          totalProducts: products.length,
          lowStockCount: lowStockAlerts.length,
          pendingOrdersCount,
          activeUsersCount
        },
        branchPerformance: report.branchBreakdown,
        topProducts: report.topProducts,
        paymentBreakdown: report.paymentBreakdown,
        lowStockAlerts: lowStockAlerts.slice(0, 12),
        recentSales: report.recentSales.slice(0, 10)
      };
    }
  };
}

module.exports = { createMemoryStore, computeTier, summarizePayments };
