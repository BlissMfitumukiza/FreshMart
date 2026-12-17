-- FreshMart Supermarket Management System - PostgreSQL Schema & Seed Data

CREATE TABLE IF NOT EXISTS branches (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  contact_person VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(120),
  category VARCHAR(80) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  reorder_level INTEGER NOT NULL DEFAULT 15,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS branch_inventory (
  id SERIAL PRIMARY KEY,
  branch_id INTEGER NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (branch_id, product_id)
);

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  loyalty_code VARCHAR(30) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) UNIQUE NOT NULL,
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  tier VARCHAR(20) NOT NULL DEFAULT 'Bronze',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales (
  id SERIAL PRIMARY KEY,
  receipt_number VARCHAR(40) UNIQUE NOT NULL,
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  cashier_name VARCHAR(100) NOT NULL DEFAULT 'Cashier 1',
  payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash',
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  points_earned INTEGER NOT NULL DEFAULT 0,
  points_redeemed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sale_items (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  line_total INTEGER NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id SERIAL PRIMARY KEY,
  po_number VARCHAR(40) UNIQUE NOT NULL,
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost INTEGER NOT NULL CHECK (unit_cost >= 0),
  total_cost INTEGER NOT NULL CHECK (total_cost >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  ordered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  received_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'manager', 'cashier')),
  branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed 3 Kigali branches
INSERT INTO branches (code, name, location, phone) VALUES
  ('KGL-HT', 'FreshMart Kigali Heights', 'KG 7 Ave, Kimihurura, Kigali', '+250 788 100 101'),
  ('KGL-KM', 'FreshMart Kimironko', 'KG 11 Ave, Kimironko, Kigali', '+250 788 100 102'),
  ('KGL-NY', 'FreshMart Nyabugogo', 'KN 1 Rd, Nyabugogo, Kigali', '+250 788 100 103')
ON CONFLICT (code) DO NOTHING;

-- Seed suppliers
INSERT INTO suppliers (name, contact_person, phone, email, category) VALUES
  ('Inyange Industries', 'Jean Bosco Mugisha', '+250 788 201 001', 'orders@inyange.rw', 'Dairy & Beverages'),
  ('Rwanda Mountain Tea', 'Diane Uwimana', '+250 788 202 002', 'supply@rmtea.rw', 'Beverages'),
  ('Kigali Fresh Farms', 'Patrick Habimana', '+250 788 203 003', 'sales@kigalifresh.rw', 'Fresh Produce'),
  ('Bakhresa Grain Milling Rwanda', 'Amina Mukamana', '+250 788 204 004', 'orders@bakhresa.rw', 'Pantry & Grains'),
  ('Sulfo Rwanda Industries', 'Eric Ndayisaba', '+250 788 205 005', 'trade@sulfo.rw', 'Household & Care')
ON CONFLICT DO NOTHING;

-- Seed products (prices in RWF)
INSERT INTO products (sku, name, category, unit_price, reorder_level, supplier_id) VALUES
  ('FM-1001', 'Inyange Fresh Milk 1L', 'Dairy & Beverages', 1500, 20, 1),
  ('FM-1002', 'Inyange Drinking Water 500ml', 'Dairy & Beverages', 500, 40, 1),
  ('FM-1003', 'Rwanda Mountain Black Tea 250g', 'Beverages', 2200, 15, 2),
  ('FM-1004', 'Kigali Organic Avocados (1kg)', 'Fresh Produce', 1800, 15, 3),
  ('FM-1005', 'Fresh Tomatoes (1kg)', 'Fresh Produce', 1200, 20, 3),
  ('FM-1006', 'Azam Wheat Flour 2kg', 'Pantry & Grains', 3400, 15, 4),
  ('FM-1007', 'Basmati Rice 5kg', 'Pantry & Grains', 9500, 10, 4),
  ('FM-1008', 'Sulfo Cooking Oil 2L', 'Household & Care', 6800, 12, 5),
  ('FM-1009', 'Fresh Wholemeal Bread', 'Bakery', 1600, 15, 4),
  ('FM-1010', 'Inyange Mango Juice 1L', 'Dairy & Beverages', 2400, 20, 1)
ON CONFLICT (sku) DO NOTHING;

-- Seed branch inventory across all 3 branches
INSERT INTO branch_inventory (branch_id, product_id, quantity)
SELECT b.id, p.id,
  CASE
    WHEN p.sku IN ('FM-1002', 'FM-1001') THEN 65 - (b.id * 5)
    WHEN p.sku = 'FM-1007' AND b.code = 'KGL-KM' THEN 7
    WHEN p.sku = 'FM-1008' AND b.code = 'KGL-NY' THEN 9
    ELSE 30 + ((b.id * 7 + p.id * 3) % 25)
  END
FROM branches b
CROSS JOIN products p
ON CONFLICT (branch_id, product_id) DO NOTHING;

-- Seed loyalty customers
INSERT INTO customers (loyalty_code, full_name, phone, points, tier) VALUES
  ('FM-LOY-001', 'Claudine Uwase', '+250 788 310 111', 420, 'Silver'),
  ('FM-LOY-002', 'Emmanuel Nshimiyimana', '+250 788 310 222', 1150, 'Gold'),
  ('FM-LOY-003', 'Grace Ingabire', '+250 788 310 333', 95, 'Bronze'),
  ('FM-LOY-004', 'Olivier Karekezi', '+250 788 310 444', 680, 'Silver')
ON CONFLICT (loyalty_code) DO NOTHING;

-- Seed initial purchase orders
INSERT INTO purchase_orders (po_number, branch_id, supplier_id, product_id, quantity, unit_cost, total_cost, status)
SELECT 'PO-2026-001', b.id, s.id, p.id, 40, 7800, 312000, 'PENDING'
FROM branches b, suppliers s, products p
WHERE b.code = 'KGL-KM' AND s.id = p.supplier_id AND p.sku = 'FM-1007'
ON CONFLICT (po_number) DO NOTHING;

INSERT INTO purchase_orders (po_number, branch_id, supplier_id, product_id, quantity, unit_cost, total_cost, status, received_at)
SELECT 'PO-2026-002', b.id, s.id, p.id, 50, 1200, 60000, 'RECEIVED', CURRENT_TIMESTAMP - INTERVAL '1 day'
FROM branches b, suppliers s, products p
WHERE b.code = 'KGL-HT' AND s.id = p.supplier_id AND p.sku = 'FM-1001'
ON CONFLICT (po_number) DO NOTHING;

-- Seed system administrator, branch managers, and cashiers (passwords hashed with bcrypt)
INSERT INTO users (full_name, email, password_hash, role, branch_id, is_active) VALUES
  ('FreshMart System Admin', 'admin@freshmart.rw', '$2a$10$pgijB7bitLrffQd4DRcMV.4z9U.PSLcNg1a2VbHTO2UKkMulcPe0K', 'admin', NULL, TRUE),
  ('Aline Mukamana (Kigali Heights)', 'kigaliheights@freshmart.rw', '$2a$10$pO7dqysxqBLhs1APfDUxe.nNIaoD/KKia4LXNeRV1iF/e.REj4wBi', 'manager', 1, TRUE),
  ('David Kayitare (Kimironko)', 'kimironko@freshmart.rw', '$2a$10$pO7dqysxqBLhs1APfDUxe.nNIaoD/KKia4LXNeRV1iF/e.REj4wBi', 'manager', 2, TRUE),
  ('Sandrine Uwimana (Nyabugogo)', 'nyabugogo@freshmart.rw', '$2a$10$pO7dqysxqBLhs1APfDUxe.nNIaoD/KKia4LXNeRV1iF/e.REj4wBi', 'manager', 3, TRUE),
  ('Jean Claude (Cashier Heights)', 'cashier.ht@freshmart.rw', '$2a$10$zjjmmoQR552.cyPJsSmryOgXnYD5nNNlDB9kVXC5XA6qh7Coau2n2', 'cashier', 1, TRUE)
ON CONFLICT (email) DO NOTHING;
