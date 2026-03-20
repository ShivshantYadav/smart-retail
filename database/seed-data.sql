-- ============================================================
-- SmartRetail PRO - Seed Data
-- Run AFTER schema.sql
-- Password for ALL accounts: SmartRetail@2024
-- ============================================================
USE smartretail_pro;

-- Fix column defaults first
ALTER TABLE users MODIFY COLUMN phone_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users MODIFY COLUMN email_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users MODIFY COLUMN active BOOLEAN DEFAULT TRUE;

-- Clear existing data (safe re-run)
SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE activity_logs;
TRUNCATE TABLE bill_items;
TRUNCATE TABLE bills;
TRUNCATE TABLE inventory_transactions;
TRUNCATE TABLE purchase_order_items;
TRUNCATE TABLE purchase_orders;
TRUNCATE TABLE coupons;
TRUNCATE TABLE customers;
TRUNCATE TABLE products;
TRUNCATE TABLE suppliers;
TRUNCATE TABLE users;
TRUNCATE TABLE stores;
SET FOREIGN_KEY_CHECKS=1;

-- STORES
INSERT INTO stores (name, code, gst_number, address, city, state, pincode, phone, email, status, plan) VALUES
('SmartMart - Andheri West', 'MUM-001', '27AABCS1234A1ZK', 'Shop 1-5, Infinity Mall, New Link Rd', 'Mumbai', 'Maharashtra', '400053', '02226751001', 'andheri@smartmart.in', 'ACTIVE', 'ENTERPRISE'),
('SmartMart - Bandra East',  'MUM-002', '27AABCS1234B2ZK', '45, Hill Road, Linking Road',          'Mumbai', 'Maharashtra', '400050', '02226751002', 'bandra@smartmart.in',  'ACTIVE', 'PROFESSIONAL'),
('SmartMart - Pune Kothrud', 'PUN-001', '27AABCS1234C3ZK', '12, Paud Road, Kothrud',               'Pune',   'Maharashtra', '411038', '02026751003', 'kothrud@smartmart.in', 'ACTIVE', 'PROFESSIONAL');

-- USERS (BCrypt strength 10, password = SmartRetail@2024)
INSERT INTO users (username, password, name, email, phone, role, store_id, active, email_verified, phone_verified) VALUES
-- Super Admin
('superadmin',       '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Super Admin',   'superadmin@smartmart.in',       '9900000001', 'SUPER_ADMIN', NULL, TRUE, TRUE, FALSE),
-- MUM-001
('admin.andheri',    '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Rajesh Kumar',  'admin.andheri@smartmart.in',    '9900000002', 'STORE_ADMIN', 1, TRUE, TRUE, FALSE),
('manager.andheri',  '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Priya Sharma',  'manager.andheri@smartmart.in',  '9900000003', 'MANAGER',     1, TRUE, TRUE, FALSE),
('cashier1.andheri', '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Amit Patel',    'cashier1.andheri@smartmart.in', '9900000004', 'CASHIER',     1, TRUE, TRUE, FALSE),
('cashier2.andheri', '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Sunita Verma',  'cashier2.andheri@smartmart.in', '9900000005', 'CASHIER',     1, TRUE, TRUE, FALSE),
-- MUM-002
('admin.bandra',     '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Vikram Singh',  'admin.bandra@smartmart.in',     '9900000006', 'STORE_ADMIN', 2, TRUE, TRUE, FALSE),
('manager.bandra',   '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Meena Joshi',   'manager.bandra@smartmart.in',   '9900000007', 'MANAGER',     2, TRUE, TRUE, FALSE),
('cashier1.bandra',  '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Ravi Desai',    'cashier1.bandra@smartmart.in',  '9900000008', 'CASHIER',     2, TRUE, TRUE, FALSE),
('cashier2.bandra',  '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Kavita Nair',   'cashier2.bandra@smartmart.in',  '9900000009', 'CASHIER',     2, TRUE, TRUE, FALSE),
-- PUN-001
('admin.kothrud',    '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Suresh Patil',  'admin.kothrud@smartmart.in',    '9900000010', 'STORE_ADMIN', 3, TRUE, TRUE, FALSE),
('manager.kothrud',  '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Asha Kulkarni', 'manager.kothrud@smartmart.in',  '9900000011', 'MANAGER',     3, TRUE, TRUE, FALSE),
('cashier1.kothrud', '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Deepak More',   'cashier1.kothrud@smartmart.in', '9900000012', 'CASHIER',     3, TRUE, TRUE, FALSE),
('cashier2.kothrud', '$2a$10$slYQmyNdgTY18LMEXqpSOeCiPElLAXaV/GTl7Vs17jJNFiFKb.CKC', 'Anita Bhosale', 'cashier2.kothrud@smartmart.in', '9900000013', 'CASHIER',     3, TRUE, TRUE, FALSE);

-- SUPPLIERS
INSERT INTO suppliers (name, contact_person, phone, email, gstin, address, city, state, category, payment_terms, status, store_id) VALUES
('Hindustan Unilever Ltd',   'Sandeep Mehta', '9811000001', 'orders@hul.in',      '27AAACH0990A1ZH', 'HUL House, Churchgate',          'Mumbai', 'Maharashtra', 'FMCG',       'NET30', 'ACTIVE', 1),
('Nestlé India',             'Prashant Dube', '9811000002', 'supply@nestle.in',   '07AAACN0561A1ZL', 'Nestlé House, DLF Gurgaon',      'Gurgaon','Haryana',     'Food',       'NET21', 'ACTIVE', 1),
('Amul (GCMMF)',             'Kunal Shah',    '9811000003', 'sales@amul.coop',    '24AAACG0242A1ZD', 'Amul Dairy Road, Anand',          'Anand',  'Gujarat',     'Dairy',      'NET15', 'ACTIVE', 1),
('Parle Products Pvt Ltd',   'Vijay Naik',    '9811000004', 'dist@parle.in',      '27AAACP0254A1ZI', 'Parle Products, Vile Parle',      'Mumbai', 'Maharashtra', 'Bakery',     'NET30', 'ACTIVE', 2),
('Dabur India Ltd',          'Anil Chopra',   '9811000005', 'trade@dabur.com',    '07AAACD0398A2ZE', 'Dabur India, Okhla Industrial',   'Delhi',  'Delhi',       'Healthcare', 'NET30', 'ACTIVE', 2),
('Godrej Consumer Products', 'Nisha Pillai',  '9811000006', 'orders@godrejcp.com','27AAACG0110A1ZJ', 'Pirojshanagar, Eastern Express',  'Mumbai', 'Maharashtra', 'Home Care',  'NET30', 'ACTIVE', 3);

-- PRODUCTS
INSERT INTO products (name, brand, category, sku, barcode, purchase_price, selling_price, mrp, gst_percentage, hsn_code, stock_quantity, reorder_level, reorder_quantity, discount_percentage, unit, store_id, supplier_id, status) VALUES
('Surf Excel Easy Wash 1kg',     'Surf Excel',  'Detergents',   'SE-EW-1KG',   '8901030000001', 155.00, 195.00, 200.00, 18, '34022090', 85,  20, 100, 0, 'PCS', 1, 1, 'ACTIVE'),
('Vim Dishwash Gel Lemon 750ml', 'Vim',         'Dishwash',     'VIM-GEL-750', '8901030000002', 78.00,  99.00,  105.00, 18, '34022090', 65,  15,  80, 0, 'PCS', 1, 1, 'ACTIVE'),
('Dove Body Wash 190ml',         'Dove',        'Personal Care','DVB-DN-190',  '8901030000003', 145.00, 185.00, 199.00, 18, '33051090', 45,  10,  60, 0, 'PCS', 1, 1, 'ACTIVE'),
('Maggi 2-Minute Noodles 70g',   'Maggi',       'Noodles',      'MAG-MAS-70',  '8901030000010', 12.00,  15.00,   15.00,  5, '19023010', 300, 50, 300, 0, 'PCS', 1, 2, 'ACTIVE'),
('Nescafe Classic 100g',         'Nescafe',     'Beverages',    'NCF-CLS-100', '8901030000011', 170.00, 215.00, 230.00, 28, '21011110', 60,  15,  80, 0, 'PCS', 1, 2, 'ACTIVE'),
('Amul Taaza Milk 1L',           'Amul',        'Dairy',        'AMU-TTM-1L',  '8901030000020', 52.00,  62.00,   62.00,  5, '04011010', 100, 30, 120, 0, 'PCS', 1, 3, 'ACTIVE'),
('Amul Butter 500g',             'Amul',        'Dairy',        'AMU-BUT-500', '8901030000021', 210.00, 259.00, 270.00, 12, '04051090', 70,  20,  80, 0, 'PCS', 1, 3, 'ACTIVE'),
('Parle-G Biscuits 400g',        'Parle',       'Biscuits',     'PAR-G-400',   '8901030000030', 38.00,  49.00,   50.00, 18, '19053100', 250, 50, 300, 0, 'PCS', 2, 4, 'ACTIVE'),
('Chyawanprash Dabur 1kg',       'Dabur',       'Healthcare',   'DAB-CP-1KG',  '8901030000040', 195.00, 250.00, 270.00, 12, '21069099', 60,  15,  60, 0, 'PCS', 2, 5, 'ACTIVE'),
('Real Juice Mixed Fruit 1L',    'Dabur',       'Beverages',    'DAB-RJ-1L',   '8901030000041', 75.00,  99.00,  105.00, 12, '20098990', 90,  20, 100, 0, 'PCS', 2, 5, 'ACTIVE'),
('Good Knight Flash 45ml',       'Godrej',      'Pest Control', 'GGK-GF-45',   '8901030000050', 55.00,  72.00,   78.00, 18, '38089190', 75,  20,  80, 0, 'PCS', 3, 6, 'ACTIVE'),
('Aashirvaad Atta 5kg',          'Aashirvaad',  'Staples',      'ASH-WW-5KG',  '8901030000060', 210.00, 265.00, 280.00,  5, '11010000', 50,  15,  60, 0, 'PCS', 1, 1, 'ACTIVE');

-- CUSTOMERS
INSERT INTO customers (name, phone, email, city, state, loyalty_points, total_purchases, total_visits, tier, store_id) VALUES
('Rahul Mehta',   '9876543201', 'rahul.mehta@gmail.com',   'Mumbai', 'Maharashtra', 450,  8500.00,  12, 'SILVER',   1),
('Priya Joshi',   '9876543202', 'priya.joshi@gmail.com',   'Mumbai', 'Maharashtra', 1200, 24000.00, 28, 'GOLD',     1),
('Sunita Kapoor', '9876543204', 'sunita.kapoor@gmail.com', 'Mumbai', 'Maharashtra', 3500, 72000.00, 45, 'PLATINUM', 1),
('Vikram Desai',  '9876543205', 'vikram.desai@gmail.com',  'Mumbai', 'Maharashtra', 800,  16000.00, 20, 'SILVER',   2),
('Ramesh Patel',  '9876543207', 'ramesh.patel@gmail.com',  'Pune',   'Maharashtra', 650,  13500.00, 18, 'SILVER',   3);

-- COUPONS
INSERT INTO coupons (code, description, type, value, minimum_purchase, maximum_discount, total_limit, expiry_date, active, store_id) VALUES
('WELCOME10',  'Welcome 10% off',    'PERCENT', 10.00,  200.00, 100.00, 1000, DATE_ADD(CURDATE(), INTERVAL 90 DAY), TRUE, 1),
('FLAT50',     'Flat Rs.50 off',     'FLAT',    50.00,  500.00,  50.00,  500, DATE_ADD(CURDATE(), INTERVAL 30 DAY), TRUE, 1),
('SAVE20',     '20% off grocery',    'PERCENT', 20.00, 1000.00, 200.00,  200, DATE_ADD(CURDATE(), INTERVAL 60 DAY), TRUE, 2),
('HOLIDAY100', 'Rs.100 off on 1500+','FLAT',   100.00, 1500.00, 100.00,  300, DATE_ADD(CURDATE(), INTERVAL 45 DAY), TRUE, 3);

-- VERIFY
SELECT 'STORES'    as table_name, COUNT(*) as count FROM stores
UNION ALL SELECT 'USERS',     COUNT(*) FROM users
UNION ALL SELECT 'SUPPLIERS', COUNT(*) FROM suppliers
UNION ALL SELECT 'PRODUCTS',  COUNT(*) FROM products
UNION ALL SELECT 'CUSTOMERS', COUNT(*) FROM customers
UNION ALL SELECT 'COUPONS',   COUNT(*) FROM coupons;
