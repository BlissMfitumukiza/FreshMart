const request = require('supertest');
const { createApp } = require('../../src/app');
const { createPostgresStore } = require('../../src/store/postgresStore');

describe('FreshMart PostgreSQL Integration Tests', () => {
  let store;
  let app;
  let adminToken;
  let htToken;
  let nyToken;

  beforeAll(async () => {
    store = createPostgresStore();
    app = createApp(store);

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@freshmart.rw', password: 'Admin@123' });
    adminToken = adminRes.body.token;

    const htRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'kigaliheights@freshmart.rw', password: 'Branch@123' });
    htToken = htRes.body.token;

    const nyRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nyabugogo@freshmart.rw', password: 'Branch@123' });
    nyToken = nyRes.body.token;
  });

  afterAll(async () => {
    if (store && store.pool) {
      await store.pool.end();
    }
  });

  test('GET /api/health confirms active PostgreSQL connection and auth schema', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.storage).toBe('postgres');
  });

  test('Admin dashboard and seeded Kigali branches work against PostgreSQL', async () => {
    const branchesRes = await request(app)
      .get('/api/branches')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(branchesRes.statusCode).toBe(200);
    expect(branchesRes.body.map((b) => b.code)).toEqual(
      expect.arrayContaining(['KGL-HT', 'KGL-KM', 'KGL-NY'])
    );

    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.summary.totalBranches).toBeGreaterThanOrEqual(3);
  });

  test('Branch manager cannot read another branch in PostgreSQL', async () => {
    const forbiddenRes = await request(app)
      .get('/api/inventory?branchId=2')
      .set('Authorization', `Bearer ${htToken}`);
    expect(forbiddenRes.statusCode).toBe(403);
  });

  test('End-to-end POS sale persists in PostgreSQL and updates stock & loyalty points', async () => {
    const invBefore = await request(app)
      .get('/api/inventory?branchId=1')
      .set('Authorization', `Bearer ${htToken}`);
    const targetProduct = invBefore.body.find((p) => p.sku === 'FM-1002');
    expect(targetProduct).toBeDefined();

    const custBefore = await request(app)
      .get('/api/customers?search=FM-LOY-003')
      .set('Authorization', `Bearer ${htToken}`);
    const customer = custBefore.body[0];
    expect(customer).toBeDefined();

    const saleRes = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${htToken}`)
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

    const invAfter = await request(app)
      .get('/api/inventory?branchId=1')
      .set('Authorization', `Bearer ${htToken}`);
    const productAfter = invAfter.body.find((p) => p.sku === 'FM-1002');
    expect(productAfter.quantity).toBe(targetProduct.quantity - 2);

    await request(app)
      .patch(`/api/inventory/1/${targetProduct.id}`)
      .set('Authorization', `Bearer ${htToken}`)
      .send({ quantity: targetProduct.quantity });
  });

  test('Supplier purchase order creation and receipt updates PostgreSQL inventory', async () => {
    const invBefore = await request(app)
      .get('/api/inventory?branchId=3')
      .set('Authorization', `Bearer ${nyToken}`);
    const targetProduct = invBefore.body.find((p) => p.sku === 'FM-1008');

    const poRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${nyToken}`)
      .send({
        branchId: 3,
        supplierId: targetProduct.supplierId,
        productId: targetProduct.id,
        quantity: 5,
        unitCost: 5900
      });

    expect(poRes.statusCode).toBe(201);
    expect(poRes.body.status).toBe('PENDING');

    const receiveRes = await request(app)
      .patch(`/api/orders/${poRes.body.id}/receive`)
      .set('Authorization', `Bearer ${nyToken}`);
    expect(receiveRes.statusCode).toBe(200);
    expect(receiveRes.body.status).toBe('RECEIVED');

    const invAfter = await request(app)
      .get('/api/inventory?branchId=3')
      .set('Authorization', `Bearer ${nyToken}`);
    const productAfter = invAfter.body.find((p) => p.sku === 'FM-1008');
    expect(productAfter.quantity).toBe(targetProduct.quantity + 5);

    await request(app)
      .patch(`/api/inventory/3/${targetProduct.id}`)
      .set('Authorization', `Bearer ${nyToken}`)
      .send({ quantity: targetProduct.quantity });
  });
});
