const { createPool } = require('../config/db');
const { computeTier } = require('./memoryStore');

function createPostgresStore(pool = createPool()) {
  async function withTransaction(fn) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return {
    mode: 'postgres',
    pool,

    async checkHealth() {
      await pool.query('SELECT 1');
      return { ok: true, storage: 'postgres' };
    },

    async getBranches() {
      const { rows } = await pool.query(
        'SELECT id, code, name, location, phone FROM branches ORDER BY id ASC'
      );
      return rows;
    },

    async getInventory(branchId) {
      const targetBranchId = Number(branchId || 1);
      const { rows } = await pool.query(
        `SELECT p.id, p.sku, p.name, p.category,
                p.unit_price AS "unitPrice",
                p.reorder_level AS "reorderLevel",
                p.supplier_id AS "supplierId",
                $1::int AS "branchId",
                COALESCE(bi.quantity, 0) AS quantity,
                (COALESCE(bi.quantity, 0) <= p.reorder_level) AS "lowStock",
                COALESCE(s.name, 'Unassigned') AS "supplierName"
         FROM products p
         LEFT JOIN branch_inventory bi ON bi.product_id = p.id AND bi.branch_id = $1
         LEFT JOIN suppliers s ON s.id = p.supplier_id
         ORDER BY p.id ASC`,
        [targetBranchId]
      );
      return rows;
    },

    async createProduct({ sku, name, category, unitPrice, reorderLevel = 15, supplierId = null, initialStock = 25 }) {
      return withTransaction(async (client) => {
        const existing = await client.query('SELECT id FROM products WHERE LOWER(sku) = LOWER($1)', [sku]);
        if (existing.rows.length > 0) {
          const err = new Error('Product SKU already exists');
          err.statusCode = 409;
          throw err;
        }
        const { rows } = await client.query(
          `INSERT INTO products (sku, name, category, unit_price, reorder_level, supplier_id)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id, sku, name, category, unit_price AS "unitPrice", reorder_level AS "reorderLevel", supplier_id AS "supplierId"`,
          [sku, name, category, Number(unitPrice), Number(reorderLevel), supplierId ? Number(supplierId) : null]
        );
        const product = rows[0];
        await client.query(
          `INSERT INTO branch_inventory (branch_id, product_id, quantity)
           SELECT id, $1, $2 FROM branches`,
          [product.id, Number(initialStock)]
        );
        return product;
      });
    },

    async adjustInventory(branchId, productId, quantityDelta, absoluteQuantity) {
      const bId = Number(branchId);
      const pId = Number(productId);
      return withTransaction(async (client) => {
        const { rows } = await client.query(
          `SELECT bi.quantity, p.id, p.sku, p.name, p.category,
                  p.unit_price AS "unitPrice", p.reorder_level AS "reorderLevel"
           FROM branch_inventory bi
           JOIN products p ON p.id = bi.product_id
           WHERE bi.branch_id = $1 AND bi.product_id = $2
           FOR UPDATE`,
          [bId, pId]
        );
        if (rows.length === 0) {
          const err = new Error('Branch inventory record not found');
          err.statusCode = 404;
          throw err;
        }
        const current = rows[0];
        const nextQty = absoluteQuantity !== undefined
          ? Number(absoluteQuantity)
          : current.quantity + Number(quantityDelta || 0);
        if (nextQty < 0 || Number.isNaN(nextQty)) {
          const err = new Error('Inventory quantity cannot be negative');
          err.statusCode = 400;
          throw err;
        }
        await client.query(
          'UPDATE branch_inventory SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE branch_id = $2 AND product_id = $3',
          [nextQty, bId, pId]
        );
        return {
          id: current.id,
          sku: current.sku,
          name: current.name,
          category: current.category,
          unitPrice: current.unitPrice,
          reorderLevel: current.reorderLevel,
          branchId: bId,
          quantity: nextQty,
          lowStock: nextQty <= current.reorderLevel
        };
      });
    },

    async getCustomers(search = '') {
      const q = `%${search.trim()}%`;
      const { rows } = await pool.query(
        `SELECT id, loyalty_code AS "loyaltyCode", full_name AS "fullName", phone, points, tier
         FROM customers
         WHERE full_name ILIKE $1 OR loyalty_code ILIKE $1 OR phone ILIKE $1
         ORDER BY id ASC`,
        [q]
      );
      return rows;
    },

    async createCustomer({ fullName, phone }) {
      const existing = await pool.query('SELECT id FROM customers WHERE phone = $1', [phone]);
      if (existing.rows.length > 0) {
        const err = new Error('Phone number already registered for loyalty');
        err.statusCode = 409;
        throw err;
      }
      const { rows: countRows } = await pool.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM customers');
      const nextId = Number(countRows[0].next_id);
      const loyaltyCode = `FM-LOY-${String(nextId).padStart(3, '0')}`;
      const { rows } = await pool.query(
        `INSERT INTO customers (loyalty_code, full_name, phone, points, tier)
         VALUES ($1, $2, $3, 50, 'Bronze')
         RETURNING id, loyalty_code AS "loyaltyCode", full_name AS "fullName", phone, points, tier`,
        [loyaltyCode, fullName, phone]
      );
      return rows[0];
    },

    async getSuppliers() {
      const { rows } = await pool.query(
        `SELECT id, name, contact_person AS "contactPerson", phone, email, category
         FROM suppliers ORDER BY id ASC`
      );
      return rows;
    },

    async getPurchaseOrders(branchId) {
      const params = [];
      let whereClause = '';
      if (branchId) {
        params.push(Number(branchId));
        whereClause = 'WHERE po.branch_id = $1';
      }
      const { rows } = await pool.query(
        `SELECT po.id, po.po_number AS "poNumber", po.branch_id AS "branchId",
                po.supplier_id AS "supplierId", po.product_id AS "productId",
                po.quantity, po.unit_cost AS "unitCost", po.total_cost AS "totalCost",
                po.status, po.ordered_at AS "orderedAt", po.received_at AS "receivedAt",
                b.name AS "branchName", s.name AS "supplierName",
                p.name AS "productName", p.sku
         FROM purchase_orders po
         JOIN branches b ON b.id = po.branch_id
         JOIN suppliers s ON s.id = po.supplier_id
         JOIN products p ON p.id = po.product_id
         ${whereClause}
         ORDER BY po.id DESC`,
        params
      );
      return rows;
    },

    async createPurchaseOrder({ branchId, supplierId, productId, quantity, unitCost }) {
      const qty = Number(quantity);
      const cost = Number(unitCost);
      if (qty <= 0 || cost < 0) {
        const err = new Error('Invalid quantity or unit cost');
        err.statusCode = 400;
        throw err;
      }
      const { rows: countRows } = await pool.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM purchase_orders');
      const poNumber = `PO-2026-${String(countRows[0].next_id).padStart(3, '0')}`;
      const { rows } = await pool.query(
        `INSERT INTO purchase_orders (po_number, branch_id, supplier_id, product_id, quantity, unit_cost, total_cost, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
         RETURNING id, po_number AS "poNumber", branch_id AS "branchId", supplier_id AS "supplierId",
                   product_id AS "productId", quantity, unit_cost AS "unitCost", total_cost AS "totalCost",
                   status, ordered_at AS "orderedAt", received_at AS "receivedAt"`,
        [poNumber, Number(branchId), Number(supplierId), Number(productId), qty, cost, qty * cost]
      );
      return rows[0];
    },

    async receivePurchaseOrder(poId) {
      return withTransaction(async (client) => {
        const { rows } = await client.query(
          'SELECT * FROM purchase_orders WHERE id = $1 FOR UPDATE',
          [Number(poId)]
        );
        if (rows.length === 0) {
          const err = new Error('Purchase order not found');
          err.statusCode = 404;
          throw err;
        }
        const po = rows[0];
        if (po.status === 'RECEIVED') {
          const err = new Error('Purchase order already received');
          err.statusCode = 409;
          throw err;
        }
        const { rows: updated } = await client.query(
          `UPDATE purchase_orders SET status = 'RECEIVED', received_at = CURRENT_TIMESTAMP
           WHERE id = $1
           RETURNING id, po_number AS "poNumber", branch_id AS "branchId", supplier_id AS "supplierId",
                     product_id AS "productId", quantity, unit_cost AS "unitCost", total_cost AS "totalCost",
                     status, ordered_at AS "orderedAt", received_at AS "receivedAt"`,
          [po.id]
        );
        await client.query(
          `INSERT INTO branch_inventory (branch_id, product_id, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (branch_id, product_id)
           DO UPDATE SET quantity = branch_inventory.quantity + EXCLUDED.quantity, updated_at = CURRENT_TIMESTAMP`,
          [po.branch_id, po.product_id, po.quantity]
        );
        return updated[0];
      });
    },

    async createSale({ branchId, customerId = null, cashierName = 'Cashier 1', paymentMethod = 'Cash', items, redeemPoints = 0 }) {
      const bId = Number(branchId);
      if (!Array.isArray(items) || items.length === 0) {
        const err = new Error('Cart must contain at least one item');
        err.statusCode = 400;
        throw err;
      }

      return withTransaction(async (client) => {
        const resolvedItems = [];
        let subtotal = 0;

        for (const item of items) {
          const qty = Number(item.quantity);
          if (qty <= 0) {
            const err = new Error('Invalid product quantity in cart');
            err.statusCode = 400;
            throw err;
          }
          const { rows } = await client.query(
            `SELECT p.id, p.name, p.unit_price, bi.quantity AS stock
             FROM products p
             JOIN branch_inventory bi ON bi.product_id = p.id AND bi.branch_id = $1
             WHERE p.id = $2
             FOR UPDATE OF bi`,
            [bId, Number(item.productId)]
          );
          if (rows.length === 0) {
            const err = new Error('Product not found in branch inventory');
            err.statusCode = 400;
            throw err;
          }
          const prod = rows[0];
          if (prod.stock < qty) {
            const err = new Error(`Insufficient stock for ${prod.name}`);
            err.statusCode = 409;
            throw err;
          }
          const lineTotal = prod.unit_price * qty;
          subtotal += lineTotal;
          resolvedItems.push({
            productId: prod.id,
            productName: prod.name,
            quantity: qty,
            unitPrice: prod.unit_price,
            lineTotal
          });
        }

        let customer = null;
        let pointsRedeemed = 0;
        let discount = 0;
        if (customerId) {
          const { rows: custRows } = await client.query(
            'SELECT id, loyalty_code AS "loyaltyCode", full_name AS "fullName", phone, points, tier FROM customers WHERE id = $1 FOR UPDATE',
            [Number(customerId)]
          );
          if (custRows.length === 0) {
            const err = new Error('Loyalty customer not found');
            err.statusCode = 404;
            throw err;
          }
          customer = custRows[0];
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
          await client.query(
            'UPDATE branch_inventory SET quantity = quantity - $1, updated_at = CURRENT_TIMESTAMP WHERE branch_id = $2 AND product_id = $3',
            [item.quantity, bId, item.productId]
          );
        }

        if (customer) {
          const nextPoints = customer.points - pointsRedeemed + pointsEarned;
          const nextTier = computeTier(nextPoints);
          await client.query(
            'UPDATE customers SET points = $1, tier = $2 WHERE id = $3',
            [nextPoints, nextTier, customer.id]
          );
          customer.points = nextPoints;
          customer.tier = nextTier;
        }

        const { rows: countRows } = await client.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM sales');
        const receiptNumber = `RCP-2026-${String(countRows[0].next_id).padStart(4, '0')}`;
        const { rows: saleRows } = await client.query(
          `INSERT INTO sales (receipt_number, branch_id, customer_id, cashier_name, payment_method, subtotal, discount, total_amount, points_earned, points_redeemed)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING id, receipt_number AS "receiptNumber", branch_id AS "branchId", customer_id AS "customerId",
                     cashier_name AS "cashierName", payment_method AS "paymentMethod", subtotal, discount,
                     total_amount AS "totalAmount", points_earned AS "pointsEarned",
                     points_redeemed AS "pointsRedeemed", created_at AS "createdAt"`,
          [receiptNumber, bId, customer ? customer.id : null, cashierName, paymentMethod, subtotal, discount, totalAmount, pointsEarned, pointsRedeemed]
        );
        const sale = saleRows[0];

        for (const item of resolvedItems) {
          await client.query(
            `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, line_total)
             VALUES ($1, $2, $3, $4, $5)`,
            [sale.id, item.productId, item.quantity, item.unitPrice, item.lineTotal]
          );
        }

        return { ...sale, items: resolvedItems, customer };
      });
    },

    async getSalesReport({ branchId, date } = {}) {
      const targetDate = date || new Date().toISOString().slice(0, 10);
      const params = [targetDate];
      let branchFilter = '';
      if (branchId) {
        params.push(Number(branchId));
        branchFilter = 'AND s.branch_id = $2';
      }

      const { rows: recentSales } = await pool.query(
        `SELECT s.id, s.receipt_number AS "receiptNumber", s.branch_id AS "branchId",
                s.customer_id AS "customerId", s.cashier_name AS "cashierName",
                s.payment_method AS "paymentMethod", s.subtotal, s.discount,
                s.total_amount AS "totalAmount", s.points_earned AS "pointsEarned",
                s.points_redeemed AS "pointsRedeemed", s.created_at AS "createdAt",
                b.name AS "branchName", COALESCE(c.full_name, 'Walk-in Customer') AS "customerName"
         FROM sales s
         JOIN branches b ON b.id = s.branch_id
         LEFT JOIN customers c ON c.id = s.customer_id
         WHERE DATE(s.created_at) = $1::date ${branchFilter}
         ORDER BY s.id DESC`,
        params
      );

      const totalRevenue = recentSales.reduce((sum, s) => sum + Number(s.totalAmount), 0);
      const totalDiscounts = recentSales.reduce((sum, s) => sum + Number(s.discount), 0);
      const transactionCount = recentSales.length;
      const averageBasket = transactionCount > 0 ? Math.round(totalRevenue / transactionCount) : 0;

      const { rows: topProducts } = await pool.query(
        `SELECT si.product_id AS "productId", p.name AS "productName",
                SUM(si.quantity)::int AS "unitsSold", SUM(si.line_total)::int AS revenue
         FROM sale_items si
         JOIN sales s ON s.id = si.sale_id
         JOIN products p ON p.id = si.product_id
         WHERE DATE(s.created_at) = $1::date ${branchFilter}
         GROUP BY si.product_id, p.name
         ORDER BY revenue DESC
         LIMIT 5`,
        params
      );

      const { rows: branchBreakdown } = await pool.query(
        `SELECT b.id AS "branchId", b.code AS "branchCode", b.name AS "branchName",
                COUNT(s.id)::int AS transactions,
                COALESCE(SUM(s.total_amount), 0)::int AS revenue
         FROM branches b
         LEFT JOIN sales s ON s.branch_id = b.id AND DATE(s.created_at) = $1::date
         GROUP BY b.id, b.code, b.name
         ORDER BY b.id ASC`,
        [targetDate]
      );

      return {
        date: targetDate,
        summary: { totalRevenue, totalDiscounts, transactionCount, averageBasket },
        topProducts,
        branchBreakdown,
        recentSales
      };
    }
  };
}

module.exports = { createPostgresStore };
