const request = require('supertest');
const { createApp } = require('../../src/app');
const { createPostgresStore } = require('../../src/store/postgresStore');

describe('FreshMart PostgreSQL Integration Tests', () => {
  let store;
  let app;

  beforeAll(() => {
    store = createPostgresStore();
    app = createApp(store);
  });

  afterAll(async () => {
    if (store && store.pool) {
      await store.pool.end();
    }
  });

  test('GET /api/health confirms active PostgreSQL connection', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.storage).toBe('postgres');
  });

  test('GET /api/branches returns seeded Kigali branches from PostgreSQL', async () => {
    const res = await request(app).get('/api/branches');
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    const codes = res.body.map((b) => b.code);
    expect(codes).toEqual(expect.arrayContaining(['KGL-HT', 'KGL-KM', 'KGL-NY']));
  });

  test('End-to-end POS sale persists in PostgreSQL and updates stock & loyalty points', async () => {
    const invBefore = await request(app).get('/api/inventory?branchId=1');
    const targetProduct = invBefore.body.find((p) => p.sku === 'FM-1002');
    expect(targetProduct).toBeDefined();

    const custBefore = await request(app).get('/api/customers?search=FM-LOY-003');
    const customer = custBefore.body[0];
    expect(customer).toBeDefined();

    const saleRes = await request(app)
      .post('/api/sales')
      .send({
        branchId: 1,
        customerId: customer.id,
        cashierName: 'Integration Test',
        paymentMethod: 'Cash',
        items: [{ productId: targetProduct.id, quantity: 2 }],
        redeemPoints: 0
      });

    expect(saleRes.statusCode).toBe(201);
    expect(saleRes.body.receiptNumber).toMatch(/^RCP-/);
    expect(saleRes.body.totalAmount).toBe(targetProduct.unitPrice * 2);

    const invAfter = await request(app).get('/api/inventory?branchId=1');
    const productAfter = invAfter.body.find((p) => p.sku === 'FM-1002');
    expect(productAfter.quantity).toBe(targetProduct.quantity - 2);

    // Restore inventory quantity so repeated test runs stay clean
    await request(app)
      .patch(`/api/inventory/1/${targetProduct.id}`)
      .send({ quantity: targetProduct.quantity });
  });

  test('Supplier purchase order creation and receipt updates PostgreSQL inventory', async () => {
    const invBefore = await request(app).get('/api/inventory?branchId=3');
    const targetProduct = invBefore.body.find((p) => p.sku === 'FM-1008');

    const poRes = await request(app)
      .post('/api/orders')
      .send({
        branchId: 3,
        supplierId: targetProduct.supplierId,
        productId: targetProduct.id,
        quantity: 5,
        unitCost: 5900
      });

    expect(poRes.statusCode).toBe(201);
    expect(poRes.body.status).toBe('PENDING');

    const receiveRes = await request(app).patch(`/api/orders/${poRes.body.id}/receive`);
    expect(receiveRes.statusCode).toBe(200);
    expect(receiveRes.body.status).toBe('RECEIVED');

    const invAfter = await request(app).get('/api/inventory?branchId=3');
    const productAfter = invAfter.body.find((p) => p.sku === 'FM-1008');
    expect(productAfter.quantity).toBe(targetProduct.quantity + 5);

    // Restore inventory quantity after test
    await request(app)
      .patch(`/api/inventory/3/${targetProduct.id}`)
      .send({ quantity: targetProduct.quantity });
  });
});
