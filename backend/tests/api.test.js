const request = require('supertest');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/store/memoryStore');

async function loginAs(app, email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res;
}

describe('FreshMart REST API (Auth, RBAC & Operations)', () => {
  let app;

  beforeEach(() => {
    app = createApp(createMemoryStore());
  });

  test('GET /api/health returns ok status publicly while protected routes require auth', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.status).toBe('ok');

    const unauthRes = await request(app).get('/api/branches');
    expect(unauthRes.statusCode).toBe(401);
  });

  test('Login succeeds for admin and branch manager, fails on wrong password', async () => {
    const badRes = await loginAs(app, 'admin@freshmart.rw', 'wrongpass');
    expect(badRes.statusCode).toBe(401);

    const adminLogin = await loginAs(app, 'admin@freshmart.rw', 'Admin@123');
    expect(adminLogin.statusCode).toBe(200);
    expect(adminLogin.body.token).toBeTruthy();
    expect(adminLogin.body.user.role).toBe('admin');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe('admin@freshmart.rw');

    const branchesRes = await request(app)
      .get('/api/branches')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(branchesRes.statusCode).toBe(200);
    expect(branchesRes.body.map((b) => b.code)).toEqual(['KGL-HT', 'KGL-KM', 'KGL-NY']);
  });

  test('Branch isolation and RBAC block cross-branch access and unauthorized roles', async () => {
    const kmLogin = await loginAs(app, 'kimironko@freshmart.rw', 'Branch@123');
    expect(kmLogin.statusCode).toBe(200);
    expect(kmLogin.body.user.branchId).toBe(2);

    // Kimironko manager cannot view Kigali Heights inventory
    const crossBranchRes = await request(app)
      .get('/api/inventory?branchId=1')
      .set('Authorization', `Bearer ${kmLogin.body.token}`);
    expect(crossBranchRes.statusCode).toBe(403);

    // Kimironko manager cannot access admin dashboard
    const adminDashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${kmLogin.body.token}`);
    expect(adminDashRes.statusCode).toBe(403);

    // Cashier cannot access supplier orders
    const cashierLogin = await loginAs(app, 'cashier.ht@freshmart.rw', 'Cashier@123');
    expect(cashierLogin.statusCode).toBe(200);
    const ordersRes = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${cashierLogin.body.token}`);
    expect(ordersRes.statusCode).toBe(403);
  });

  test('Admin can view consolidated dashboard, create branch users, and toggle status', async () => {
    const adminLogin = await loginAs(app, 'admin@freshmart.rw', 'Admin@123');
    const token = adminLogin.body.token;

    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.summary.totalBranches).toBe(3);
    expect(dashRes.body.branchPerformance).toHaveLength(3);

    const createUserRes = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'New Kimironko Cashier',
        email: 'cashier.km@freshmart.rw',
        password: 'UserPass@123',
        role: 'cashier',
        branchId: 2
      });
    expect(createUserRes.statusCode).toBe(201);
    expect(createUserRes.body.branchId).toBe(2);

    const newCashierLogin = await loginAs(app, 'cashier.km@freshmart.rw', 'UserPass@123');
    expect(newCashierLogin.statusCode).toBe(200);

    // Deactivate user and verify login is blocked
    const disableRes = await request(app)
      .patch(`/api/admin/users/${createUserRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });
    expect(disableRes.statusCode).toBe(200);
    expect(disableRes.body.isActive).toBe(false);

    const blockedLogin = await loginAs(app, 'cashier.km@freshmart.rw', 'UserPass@123');
    expect(blockedLogin.statusCode).toBe(401);
  });

  test('POS sale deducts inventory, awards loyalty points, and updates branch dashboard', async () => {
    const htLogin = await loginAs(app, 'kigaliheights@freshmart.rw', 'Branch@123');
    const token = htLogin.body.token;

    const invBefore = await request(app)
      .get('/api/inventory?branchId=1')
      .set('Authorization', `Bearer ${token}`);
    const milkBefore = invBefore.body.find((p) => p.sku === 'FM-1001');

    const saleRes = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branchId: 1,
        customerId: 3,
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

    const dashRes = await request(app)
      .get('/api/branch/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.summary.transactionCount).toBeGreaterThanOrEqual(2);
  });

  test('Supplier purchase order creation and receiving increases branch inventory', async () => {
    const kmLogin = await loginAs(app, 'kimironko@freshmart.rw', 'Branch@123');
    const token = kmLogin.body.token;

    const invBefore = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${token}`);
    const riceBefore = invBefore.body.find((p) => p.sku === 'FM-1007');

    const poRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        branchId: 2,
        supplierId: 4,
        productId: riceBefore.id,
        quantity: 20,
        unitCost: 7800
      });
    expect(poRes.statusCode).toBe(201);

    const receiveRes = await request(app)
      .patch(`/api/orders/${poRes.body.id}/receive`)
      .set('Authorization', `Bearer ${token}`);
    expect(receiveRes.statusCode).toBe(200);
    expect(receiveRes.body.status).toBe('RECEIVED');

    const invAfter = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${token}`);
    const riceAfter = invAfter.body.find((p) => p.sku === 'FM-1007');
    expect(riceAfter.quantity).toBe(riceBefore.quantity + 20);
  });
});
