const request = require('supertest');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/store/memoryStore');

describe('FreshMart REST API', () => {
  let app;

  beforeEach(() => {
    app = createApp(createMemoryStore());
  });

  test('GET /api/health returns ok status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('freshmart-backend');
  });

  test('GET /api/branches returns all 3 Kigali branches', async () => {
    const res = await request(app).get('/api/branches');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body.map((b) => b.code)).toEqual(['KGL-HT', 'KGL-KM', 'KGL-NY']);
  });

  test('POS sale deducts inventory, awards loyalty points, and updates daily sales report', async () => {
    const invBefore = await request(app).get('/api/inventory?branchId=1');
    const milkBefore = invBefore.body.find((p) => p.sku === 'FM-1001');

    const saleRes = await request(app)
      .post('/api/sales')
      .send({
        branchId: 1,
        customerId: 3, // Grace Ingabire (95 pts)
        cashierName: 'Tester',
        paymentMethod: 'Mobile Money',
        items: [{ productId: milkBefore.id, quantity: 4 }],
        redeemPoints: 20
      });

    expect(saleRes.statusCode).toBe(201);
    expect(saleRes.body.subtotal).toBe(6000);
    expect(saleRes.body.discount).toBe(200);
    expect(saleRes.body.totalAmount).toBe(5800);
    expect(saleRes.body.pointsEarned).toBe(11);
    expect(saleRes.body.customer.points).toBe(95 - 20 + 11);

    const invAfter = await request(app).get('/api/inventory?branchId=1');
    const milkAfter = invAfter.body.find((p) => p.sku === 'FM-1001');
    expect(milkAfter.quantity).toBe(milkBefore.quantity - 4);

    const reportRes = await request(app).get('/api/sales?branchId=1');
    expect(reportRes.statusCode).toBe(200);
    expect(reportRes.body.summary.transactionCount).toBeGreaterThanOrEqual(2);
  });

  test('POS sale fails with 409 when stock is insufficient', async () => {
    const res = await request(app)
      .post('/api/sales')
      .send({
        branchId: 2,
        items: [{ productId: 7, quantity: 999 }]
      });
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/Insufficient stock/i);
  });

  test('Supplier purchase order creation and receiving increases branch inventory', async () => {
    const invBefore = await request(app).get('/api/inventory?branchId=2');
    const riceBefore = invBefore.body.find((p) => p.sku === 'FM-1007');

    const poRes = await request(app)
      .post('/api/orders')
      .send({
        branchId: 2,
        supplierId: 4,
        productId: riceBefore.id,
        quantity: 20,
        unitCost: 7800
      });
    expect(poRes.statusCode).toBe(201);
    expect(poRes.body.status).toBe('PENDING');

    const receiveRes = await request(app).patch(`/api/orders/${poRes.body.id}/receive`);
    expect(receiveRes.statusCode).toBe(200);
    expect(receiveRes.body.status).toBe('RECEIVED');

    const invAfter = await request(app).get('/api/inventory?branchId=2');
    const riceAfter = invAfter.body.find((p) => p.sku === 'FM-1007');
    expect(riceAfter.quantity).toBe(riceBefore.quantity + 20);
  });

  test('Inventory product creation and loyalty customer registration work', async () => {
    const prodRes = await request(app)
      .post('/api/products')
      .send({
        sku: 'FM-9001',
        name: 'Kigali Honey 500g',
        category: 'Pantry & Grains',
        unitPrice: 4500,
        reorderLevel: 10,
        supplierId: 3,
        initialStock: 15
      });
    expect(prodRes.statusCode).toBe(201);

    const custRes = await request(app)
      .post('/api/customers')
      .send({
        fullName: 'Jean Paul Bizimana',
        phone: '+250 788 999 000'
      });
    expect(custRes.statusCode).toBe(201);
    expect(custRes.body.loyaltyCode).toMatch(/^FM-LOY-/);
    expect(custRes.body.points).toBe(50);
  });
});
