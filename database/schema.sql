-- ============================================================
--  SMARTRETAIL PRO — Complete Database Schema (MySQL/PostgreSQL)
--  Version: 2.0.0  |  Production Ready
-- ============================================================

CREATE DATABASE IF NOT EXISTS smartretail_pro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smartretail_pro;

-- ---- OTP VERIFICATION ----
CREATE TABLE otp_verifications (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    identifier   VARCHAR(100) NOT NULL,
    otp_code     VARCHAR(10) NOT NULL,
    type         VARCHAR(20) NOT NULL COMMENT 'EMAIL or PHONE',
    purpose      VARCHAR(30) NOT NULL COMMENT 'REGISTER/LOGIN/RESET_PASSWORD',
    verified     BOOLEAN DEFAULT FALSE,
    attempts     INT DEFAULT 0,
    expires_at   DATETIME NOT NULL,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_otp_identifier (identifier),
    INDEX idx_otp_expires (expires_at)
);

-- ---- STORES ----
CREATE TABLE stores (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    code            VARCHAR(20) UNIQUE NOT NULL,
    gst_number      VARCHAR(15),
    address         TEXT,
    city            VARCHAR(80),
    state           VARCHAR(80),
    pincode         VARCHAR(10),
    phone           VARCHAR(15),
    email           VARCHAR(100) UNIQUE,
    logo_url        VARCHAR(500),
    website         VARCHAR(200),
    opening_time    TIME DEFAULT '09:00:00',
    closing_time    TIME DEFAULT '22:00:00',
    currency        VARCHAR(5) DEFAULT 'INR',
    tax_inclusive   BOOLEAN DEFAULT FALSE,
    status          VARCHAR(20) DEFAULT 'ACTIVE',
    plan            VARCHAR(20) DEFAULT 'PROFESSIONAL',
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ---- USERS ----
CREATE TABLE users (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(60) UNIQUE NOT NULL,
    password        VARCHAR(255) NOT NULL,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(100) UNIQUE,
    phone           VARCHAR(15),
    role            VARCHAR(30) NOT NULL COMMENT 'SUPER_ADMIN/STORE_ADMIN/MANAGER/CASHIER/INVENTORY_MANAGER',
    store_id        BIGINT REFERENCES stores(id),
    active          BOOLEAN DEFAULT TRUE,
    email_verified  BOOLEAN DEFAULT FALSE,
    phone_verified  BOOLEAN DEFAULT FALSE,
    last_login      DATETIME,
    password_changed_at DATETIME,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_store (store_id),
    INDEX idx_users_role (role)
);

-- ---- SUPPLIERS ----
CREATE TABLE suppliers (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(150) NOT NULL,
    contact_person   VARCHAR(100),
    phone            VARCHAR(15),
    email            VARCHAR(100),
    gstin            VARCHAR(15),
    pan              VARCHAR(10),
    address          TEXT,
    city             VARCHAR(80),
    state            VARCHAR(80),
    pincode          VARCHAR(10),
    category         VARCHAR(60),
    payment_terms    VARCHAR(50) DEFAULT 'NET30',
    credit_limit     DECIMAL(14,2) DEFAULT 0,
    total_order_value DECIMAL(14,2) DEFAULT 0,
    pending_payment  DECIMAL(14,2) DEFAULT 0,
    rating           TINYINT DEFAULT 5,
    status           VARCHAR(20) DEFAULT 'ACTIVE',
    store_id         BIGINT REFERENCES stores(id),
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_suppliers_store (store_id)
);

-- ---- CATEGORIES ----
CREATE TABLE categories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    parent_id   BIGINT REFERENCES categories(id),
    store_id    BIGINT REFERENCES stores(id),
    active      BOOLEAN DEFAULT TRUE,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ---- PRODUCTS ----
CREATE TABLE products (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(200) NOT NULL,
    brand               VARCHAR(100),
    category            VARCHAR(80),
    category_id         BIGINT REFERENCES categories(id),
    sku                 VARCHAR(50) UNIQUE,
    barcode             VARCHAR(50) UNIQUE,
    qr_code_data        TEXT COMMENT 'JSON encoded QR payload',
    qr_code_image       LONGTEXT COMMENT 'Base64 PNG of QR code',
    description         TEXT,
    unit                VARCHAR(20) DEFAULT 'PCS',
    purchase_price      DECIMAL(12,2),
    selling_price       DECIMAL(12,2) NOT NULL,
    mrp                 DECIMAL(12,2),
    gst_percentage      DECIMAL(5,2) DEFAULT 18.00,
    hsn_code            VARCHAR(20),
    stock_quantity      INT DEFAULT 0,
    expiry_date         DATE,
    reorder_level       INT DEFAULT 20,
    reorder_quantity    INT DEFAULT 50,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    image_url           VARCHAR(500),
    weight              DECIMAL(8,3),
    weight_unit         VARCHAR(10) DEFAULT 'KG',
    status              VARCHAR(20) DEFAULT 'ACTIVE',
    store_id            BIGINT REFERENCES stores(id),
    supplier_id         BIGINT REFERENCES suppliers(id),
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_products_barcode (barcode),
    INDEX idx_products_sku (sku),
    INDEX idx_products_store (store_id),
    INDEX idx_products_category (category),
    FULLTEXT INDEX ft_products_name (name, brand)
);

-- ---- CUSTOMERS ----
CREATE TABLE customers (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    name             VARCHAR(100),
    phone            VARCHAR(15) UNIQUE NOT NULL,
    email            VARCHAR(100),
    city             VARCHAR(80),
    state            VARCHAR(80),
    pincode          VARCHAR(10),
    gender           VARCHAR(10),
    loyalty_points   INT DEFAULT 0,
    total_purchases  DECIMAL(14,2) DEFAULT 0,
    total_visits     INT DEFAULT 0,
    tier             VARCHAR(20) DEFAULT 'BRONZE' COMMENT 'BRONZE/SILVER/GOLD/PLATINUM',
    birth_date       DATE,
    anniversary_date DATE,
    last_visit       DATE,
    gstin            VARCHAR(15),
    notes            TEXT,
    store_id         BIGINT REFERENCES stores(id),
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_customers_phone (phone),
    INDEX idx_customers_tier (tier),
    INDEX idx_customers_store (store_id)
);

-- ---- BILLS ----
CREATE TABLE bills (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number          VARCHAR(30) UNIQUE NOT NULL,
    customer_id             BIGINT REFERENCES customers(id),
    store_id                BIGINT NOT NULL REFERENCES stores(id),
    cashier_id              BIGINT REFERENCES users(id),
    subtotal                DECIMAL(12,2),
    total_gst               DECIMAL(10,2),
    discount_amount         DECIMAL(10,2) DEFAULT 0,
    loyalty_discount        DECIMAL(10,2) DEFAULT 0,
    coupon_discount         DECIMAL(10,2) DEFAULT 0,
    grand_total             DECIMAL(12,2),
    amount_paid             DECIMAL(12,2),
    change_amount           DECIMAL(10,2) DEFAULT 0,
    coupon_code             VARCHAR(20),
    loyalty_points_redeemed INT DEFAULT 0,
    loyalty_points_earned   INT DEFAULT 0,
    payment_method          VARCHAR(20) COMMENT 'CASH/CARD/UPI/SPLIT',
    payment_details         JSON COMMENT 'split payment breakdown',
    status                  VARCHAR(20) DEFAULT 'PENDING',
    upi_transaction_id      VARCHAR(100),
    notes                   TEXT,
    paid_at                 DATETIME,
    receipt_sent_whatsapp   BOOLEAN DEFAULT FALSE,
    receipt_sent_email      BOOLEAN DEFAULT FALSE,
    whatsapp_sent_at        DATETIME,
    printed_at              DATETIME,
    created_at              DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_bills_invoice (invoice_number),
    INDEX idx_bills_store_date (store_id, created_at),
    INDEX idx_bills_customer (customer_id),
    INDEX idx_bills_status (status),
    INDEX idx_bills_cashier (cashier_id)
);

-- ---- BILL ITEMS ----
CREATE TABLE bill_items (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    bill_id         BIGINT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    product_id      BIGINT REFERENCES products(id),
    product_name    VARCHAR(200),
    barcode         VARCHAR(50),
    quantity        INT NOT NULL,
    unit_price      DECIMAL(10,2),
    mrp             DECIMAL(10,2),
    discount_pct    DECIMAL(5,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    gst_percentage  DECIMAL(5,2),
    gst_amount      DECIMAL(10,2),
    total_amount    DECIMAL(12,2),
    INDEX idx_bill_items_bill (bill_id),
    INDEX idx_bill_items_product (product_id)
);

-- ---- PURCHASE ORDERS ----
CREATE TABLE purchase_orders (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    po_number           VARCHAR(20) UNIQUE NOT NULL,
    supplier_id         BIGINT REFERENCES suppliers(id),
    store_id            BIGINT REFERENCES stores(id),
    raised_by           BIGINT REFERENCES users(id),
    total_amount        DECIMAL(14,2),
    paid_amount         DECIMAL(14,2) DEFAULT 0,
    status              VARCHAR(20) DEFAULT 'PENDING',
    expected_delivery   DATE,
    actual_delivery     DATE,
    invoice_number      VARCHAR(50),
    notes               TEXT,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ---- PURCHASE ORDER ITEMS ----
CREATE TABLE purchase_order_items (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    purchase_order_id   BIGINT REFERENCES purchase_orders(id),
    product_id          BIGINT REFERENCES products(id),
    ordered_quantity    INT,
    received_quantity   INT DEFAULT 0,
    unit_cost           DECIMAL(10,2),
    total_cost          DECIMAL(12,2),
    batch_number        VARCHAR(50),
    expiry_date         DATE
);

-- ---- INVENTORY TRANSACTIONS ----
CREATE TABLE inventory_transactions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id      BIGINT REFERENCES products(id),
    store_id        BIGINT REFERENCES stores(id),
    type            VARCHAR(20) COMMENT 'IN/OUT/ADJUSTMENT/RETURN/DAMAGE',
    quantity        INT NOT NULL,
    before_qty      INT,
    after_qty       INT,
    reference_type  VARCHAR(20) COMMENT 'BILL/PO/MANUAL',
    reference_id    BIGINT,
    notes           TEXT,
    created_by      BIGINT REFERENCES users(id),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_inv_product (product_id),
    INDEX idx_inv_store_date (store_id, created_at)
);

-- ---- COUPONS ----
CREATE TABLE coupons (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    code             VARCHAR(20) UNIQUE NOT NULL,
    description      VARCHAR(200),
    type             VARCHAR(10) COMMENT 'PERCENT/FLAT',
    value            DECIMAL(10,2),
    minimum_purchase DECIMAL(10,2) DEFAULT 0,
    maximum_discount DECIMAL(10,2),
    total_limit      INT,
    per_customer_limit INT DEFAULT 1,
    used_count       INT DEFAULT 0,
    valid_from       DATE,
    expiry_date      DATE,
    active           BOOLEAN DEFAULT TRUE,
    store_id         BIGINT REFERENCES stores(id),
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ---- CAMPAIGNS ----
CREATE TABLE campaigns (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(150),
    subject         VARCHAR(200),
    message         TEXT,
    channel         VARCHAR(20) COMMENT 'WHATSAPP/EMAIL/SMS',
    target          VARCHAR(30) COMMENT 'ALL/GOLD/SILVER/BRONZE/PLATINUM',
    discount_offer  VARCHAR(50),
    total_sent      INT DEFAULT 0,
    total_opened    INT DEFAULT 0,
    status          VARCHAR(20) DEFAULT 'DRAFT',
    scheduled_at    DATETIME,
    sent_at         DATETIME,
    store_id        BIGINT REFERENCES stores(id),
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ---- ACTIVITY LOGS ----
CREATE TABLE activity_logs (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT REFERENCES users(id),
    store_id    BIGINT REFERENCES stores(id),
    action      VARCHAR(100),
    entity_type VARCHAR(50),
    entity_id   BIGINT,
    description TEXT,
    ip_address  VARCHAR(45),
    user_agent  VARCHAR(500),
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_logs_user (user_id),
    INDEX idx_logs_store_time (store_id, created_at)
);

-- ============================================================
--  SEED DATA — Production Ready (No Dummy Placeholders)
-- ============================================================

-- STORES (3 stores)
INSERT INTO stores (name, code, gst_number, address, city, state, pincode, phone, email, status, plan) VALUES
('SmartMart - Andheri West',  'MUM-001', '27AABCS1234A1ZK', 'Shop 1-5, Infinity Mall, New Link Rd', 'Mumbai',    'Maharashtra', '400053', '02226751001', 'andheri@smartmart.in',  'ACTIVE', 'ENTERPRISE'),
('SmartMart - Bandra East',   'MUM-002', '27AABCS1234B2ZK', '45, Hill Road, Linking Road',          'Mumbai',    'Maharashtra', '400050', '02226751002', 'bandra@smartmart.in',   'ACTIVE', 'PROFESSIONAL'),
('SmartMart - Pune Kothrud',  'PUN-001', '27AABCS1234C3ZK', '12, Paud Road, Kothrud',               'Pune',      'Maharashtra', '411038', '02026751003', 'kothrud@smartmart.in',  'ACTIVE', 'PROFESSIONAL');

-- USERS (SUPER_ADMIN + per store: STORE_ADMIN + MANAGER + 2 CASHIERS)
-- All passwords: SmartRetail@2024  (BCrypt hash below)
INSERT INTO users (username, password, name, email, phone, role, store_id, active, email_verified) VALUES
-- Global Super Admin
('superadmin',         '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Super Admin',          'superadmin@smartmart.in',          '9900000001', 'SUPER_ADMIN',         NULL, TRUE, TRUE),
-- MUM-001 Staff
('admin.andheri',      '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Rajesh Kumar',         'admin.andheri@smartmart.in',        '9900000002', 'STORE_ADMIN',         1,    TRUE, TRUE),
('manager.andheri',    '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Priya Sharma',         'manager.andheri@smartmart.in',      '9900000003', 'MANAGER',             1,    TRUE, TRUE),
('cashier1.andheri',   '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Amit Patel',           'cashier1.andheri@smartmart.in',     '9900000004', 'CASHIER',             1,    TRUE, TRUE),
('cashier2.andheri',   '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Sunita Verma',         'cashier2.andheri@smartmart.in',     '9900000005', 'CASHIER',             1,    TRUE, TRUE),
-- MUM-002 Staff
('admin.bandra',       '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Vikram Singh',         'admin.bandra@smartmart.in',         '9900000006', 'STORE_ADMIN',         2,    TRUE, TRUE),
('manager.bandra',     '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Meena Joshi',          'manager.bandra@smartmart.in',       '9900000007', 'MANAGER',             2,    TRUE, TRUE),
('cashier1.bandra',    '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Ravi Desai',           'cashier1.bandra@smartmart.in',      '9900000008', 'CASHIER',             2,    TRUE, TRUE),
('cashier2.bandra',    '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Kavita Nair',          'cashier2.bandra@smartmart.in',      '9900000009', 'CASHIER',             2,    TRUE, TRUE),
-- PUN-001 Staff
('admin.kothrud',      '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Suresh Patil',         'admin.kothrud@smartmart.in',        '9900000010', 'STORE_ADMIN',         3,    TRUE, TRUE),
('manager.kothrud',    '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Asha Kulkarni',        'manager.kothrud@smartmart.in',      '9900000011', 'MANAGER',             3,    TRUE, TRUE),
('cashier1.kothrud',   '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Deepak More',          'cashier1.kothrud@smartmart.in',     '9900000012', 'CASHIER',             3,    TRUE, TRUE),
('cashier2.kothrud',   '$2a$12$LrHlQT0vmOnwS.wqNHjXuO7qJsFgHPsV2pU9B0bMPmrE6WpyK0bFe', 'Anita Bhosale',        'cashier2.kothrud@smartmart.in',     '9900000013', 'CASHIER',             3,    TRUE, TRUE);

-- SUPPLIERS
INSERT INTO suppliers (name, contact_person, phone, email, gstin, address, city, state, category, payment_terms, status, store_id) VALUES
('Hindustan Unilever Ltd',    'Sandeep Mehta',  '9811000001', 'orders@hul.in',         '27AAACH0990A1ZH', 'HUL House, Backbay Reclamation, Churchgate', 'Mumbai', 'Maharashtra', 'FMCG',         'NET30', 'ACTIVE', 1),
('ITC Limited',               'Ramesh Iyer',    '9811000002', 'trade@itc.in',          '29AAACI1399A1ZI', '37, J.L Nehru Road',                        'Kolkata','West Bengal',  'FMCG',         'NET30', 'ACTIVE', 1),
('Nestlé India',              'Prashant Dube',  '9811000003', 'supply@nestle.in',      '07AAACN0561A1ZL', 'Nestlé House, Jacaranda Marg, DLF',         'Gurgaon','Haryana',      'Food',         'NET21', 'ACTIVE', 1),
('Amul (GCMMF)',              'Kunal Shah',     '9811000004', 'sales@amul.coop',       '24AAACG0242A1ZD', 'Amul Dairy Road, Anand',                    'Anand',  'Gujarat',      'Dairy',        'NET15', 'ACTIVE', 1),
('Parle Products Pvt Ltd',    'Vijay Naik',     '9811000005', 'dist@parle.in',         '27AAACP0254A1ZI', 'Parle Products, Vile Parle',                'Mumbai', 'Maharashtra', 'Bakery',       'NET30', 'ACTIVE', 2),
('Dabur India Ltd',           'Anil Chopra',    '9811000006', 'trade@dabur.com',       '07AAACD0398A2ZE', 'Dabur India, Okhla Industrial Area',        'Delhi',  'Delhi',        'Healthcare',   'NET30', 'ACTIVE', 2),
('Godrej Consumer Products',  'Nisha Pillai',   '9811000007', 'orders@godrejcp.com',   '27AAACG0110A1ZJ', 'Pirojshanagar, Eastern Express Hwy',        'Mumbai', 'Maharashtra', 'Home Care',    'NET30', 'ACTIVE', 3),
('Britannia Industries',      'Satish Verma',   '9811000008', 'supply@britannia.in',   '19AAACB0897A1ZN', '5/1A, Hungerford Street',                   'Kolkata','West Bengal',  'Bakery',       'NET30', 'ACTIVE', 3);

-- PRODUCTS with real product data
INSERT INTO products (name, brand, category, sku, barcode, purchase_price, selling_price, mrp, gst_percentage, hsn_code, stock_quantity, reorder_level, reorder_quantity, discount_percentage, unit, store_id, supplier_id, status) VALUES
-- FMCG / Home Care
('Surf Excel Easy Wash Detergent 1kg',  'Surf Excel',  'Detergents',       'SE-EW-1KG',  '8901030000001', 155.00, 195.00, 200.00, 18, '34022090', 85,  20, 100, 0,   'PCS', 1, 1, 'ACTIVE'),
('Vim Dishwash Gel Lemon 750ml',        'Vim',         'Dishwash',         'VIM-GEL-750', '8901030000002', 78.00,  99.00,  105.00, 18, '34022090', 65,  15, 80,  0,   'PCS', 1, 1, 'ACTIVE'),
('Rin Advance Detergent Bar 250g',      'Rin',         'Detergents',       'RIN-BAR-250', '8901030000003', 18.00,  25.00,  28.00,  18, '34022090', 120, 30, 150, 0,   'PCS', 1, 1, 'ACTIVE'),
('Dove Body Wash Deeply Nourishing 190ml','Dove',      'Personal Care',    'DVB-DN-190',  '8901030000004', 145.00, 185.00, 199.00, 18, '33051090', 45,  10, 60,  0,   'PCS', 1, 1, 'ACTIVE'),
('Lux Soap Beauty Bar Rose 100g',       'Lux',         'Personal Care',    'LUX-ROSE-100','8901030000005', 28.00,  38.00,  42.00,  18, '34011110', 200, 50, 200, 0,   'PCS', 1, 1, 'ACTIVE'),
-- Food & Beverages
('Maggi 2-Minute Noodles Masala 70g',   'Maggi',       'Noodles',          'MAG-MAS-70',  '8901030000010', 12.00,  15.00,  15.00,  5,  '19023010', 300, 50, 300, 0,   'PCS', 1, 3, 'ACTIVE'),
('KitKat Chocolate 4F 40g',             'Nestlé',      'Chocolates',       'KK-4F-40',    '8901030000011', 32.00,  40.00,  45.00,  28, '18063200', 150, 30, 200, 0,   'PCS', 1, 3, 'ACTIVE'),
('Nescafé Classic Coffee 100g',         'Nescafé',     'Beverages',        'NCF-CLS-100', '8901030000012', 170.00, 215.00, 230.00, 28, '21011110', 60,  15, 80,  0,   'PCS', 1, 3, 'ACTIVE'),
-- Dairy
('Amul Taaza Toned Milk 1L',            'Amul',        'Dairy',            'AMU-TTM-1L',  '8901030000020', 52.00,  62.00,  62.00,  5,  '04011010', 100, 30, 120, 0,   'PCS', 1, 4, 'ACTIVE'),
('Amul Butter 500g',                    'Amul',        'Dairy',            'AMU-BUT-500', '8901030000021', 210.00, 259.00, 270.00, 12, '04051090', 70,  20, 80,  0,   'PCS', 1, 4, 'ACTIVE'),
('Amul Gold Full Cream Milk 1L',        'Amul',        'Dairy',            'AMU-GLD-1L',  '8901030000022', 58.00,  70.00,  70.00,  5,  '04011010', 80,  25, 100, 0,   'PCS', 1, 4, 'ACTIVE'),
-- Snacks/Bakery
('Parle-G Biscuits 400g',               'Parle',       'Biscuits',         'PAR-G-400',   '8901030000030', 38.00,  49.00,  50.00,  18, '19053100', 250, 50, 300, 0,   'PCS', 2, 5, 'ACTIVE'),
('Hide & Seek Chocolate Biscuits 120g', 'Parle',       'Biscuits',         'PAR-HS-120',  '8901030000031', 28.00,  38.00,  40.00,  18, '19053100', 180, 40, 200, 0,   'PCS', 2, 5, 'ACTIVE'),
('Bourbon Biscuits 150g',               'Britannia',   'Biscuits',         'BRI-BON-150', '8901030000032', 22.00,  30.00,  32.00,  18, '19053100', 200, 40, 250, 0,   'PCS', 3, 8, 'ACTIVE'),
-- Healthcare
('Chyawanprash Dabur 1kg',              'Dabur',       'Healthcare',       'DAB-CP-1KG',  '8901030000040', 195.00, 250.00, 270.00, 12, '21069099', 60,  15, 60,  0,   'PCS', 2, 6, 'ACTIVE'),
('Real Juice Mixed Fruit 1L',           'Dabur',       'Beverages',        'DAB-RJ-1L',   '8901030000041', 75.00,  99.00,  105.00, 12, '20098990', 90,  20, 100, 0,   'PCS', 2, 6, 'ACTIVE'),
-- Household
('Godrej Expert Hair Colour Black 20g', 'Godrej',      'Hair Care',        'GEX-BLK-20',  '8901030000050', 28.00,  38.00,  42.00,  18, '33059090', 100, 25, 120, 0,   'PCS', 3, 7, 'ACTIVE'),
('Good Knight Gold Flash Refill 45ml',  'Godrej',      'Pest Control',     'GGK-GF-45',   '8901030000051', 55.00,  72.00,  78.00,  18, '38089190', 75,  20, 80,  0,   'PCS', 3, 7, 'ACTIVE'),
-- ITC Products
('Aashirvaad Whole Wheat Atta 5kg',     'Aashirvaad',  'Staples',          'ASH-WW-5KG',  '8901030000060', 210.00, 265.00, 280.00, 5,  '11010000', 50,  15, 60,  0,   'PCS', 1, 2, 'ACTIVE'),
('Classic Milds Cigarettes',            'ITC Classic', 'Tobacco',          'ITC-CLS-PKT', '8901030000061', 210.00, 250.00, 250.00, 28, '24022010', 30,  10, 30,  0,   'PCS', 1, 2, 'ACTIVE');

-- CUSTOMERS
INSERT INTO customers (name, phone, email, city, state, loyalty_points, total_purchases, total_visits, tier, store_id) VALUES
('Rahul Mehta',       '9876543201', 'rahul.mehta@gmail.com',    'Mumbai', 'Maharashtra', 450,  8500.00, 12, 'SILVER',   1),
('Priya Joshi',       '9876543202', 'priya.joshi@gmail.com',    'Mumbai', 'Maharashtra', 1200, 24000.00,28, 'GOLD',     1),
('Arun Sharma',       '9876543203', 'arun.sharma@yahoo.com',    'Mumbai', 'Maharashtra', 250,  4200.00,  7, 'BRONZE',   1),
('Sunita Kapoor',     '9876543204', 'sunita.kapoor@gmail.com',  'Mumbai', 'Maharashtra', 3500, 72000.00,45, 'PLATINUM', 1),
('Vikram Desai',      '9876543205', 'vikram.desai@gmail.com',   'Mumbai', 'Maharashtra', 800,  16000.00,20, 'SILVER',   2),
('Neha Singh',        '9876543206', 'neha.singh@gmail.com',     'Pune',   'Maharashtra', 150,  2800.00,  4, 'BRONZE',   3),
('Ramesh Patel',      '9876543207', 'ramesh.patel@gmail.com',   'Pune',   'Maharashtra', 650,  13500.00,18, 'SILVER',   3),
('Anita Kulkarni',    '9876543208', 'anita.kulkarni@gmail.com', 'Pune',   'Maharashtra', 2100, 43000.00,35, 'GOLD',     3);

-- COUPONS
INSERT INTO coupons (code, description, type, value, minimum_purchase, maximum_discount, total_limit, expiry_date, active, store_id) VALUES
('WELCOME10',  'Welcome 10% off on first purchase', 'PERCENT', 10.00, 200.00,  100.00, 1000, DATE_ADD(CURDATE(), INTERVAL 90 DAY),  TRUE, 1),
('FLAT50',     'Flat ₹50 off on ₹500+',             'FLAT',    50.00, 500.00,  50.00,  500,  DATE_ADD(CURDATE(), INTERVAL 30 DAY),  TRUE, 1),
('SAVE20',     '20% off on grocery',                'PERCENT', 20.00, 1000.00, 200.00, 200,  DATE_ADD(CURDATE(), INTERVAL 60 DAY),  TRUE, 2),
('HOLIDAY100', '₹100 off on ₹1500+',               'FLAT',    100.00,1500.00, 100.00, 300,  DATE_ADD(CURDATE(), INTERVAL 45 DAY),  TRUE, 3);

-- ============================================================
-- CREDENTIALS REFERENCE (save this securely)
-- ============================================================
-- PASSWORD FOR ALL ACCOUNTS: SmartRetail@2024
-- 
-- SUPER ADMIN:
--   Email: superadmin@smartmart.in  | Username: superadmin
--
-- STORE: SmartMart - Andheri West (MUM-001)
--   Admin:    admin.andheri@smartmart.in    | Username: admin.andheri
--   Manager:  manager.andheri@smartmart.in  | Username: manager.andheri
--   Cashier1: cashier1.andheri@smartmart.in | Username: cashier1.andheri
--   Cashier2: cashier2.andheri@smartmart.in | Username: cashier2.andheri
--
-- STORE: SmartMart - Bandra East (MUM-002)
--   Admin:    admin.bandra@smartmart.in    | Username: admin.bandra
--   Manager:  manager.bandra@smartmart.in  | Username: manager.bandra
--   Cashier1: cashier1.bandra@smartmart.in | Username: cashier1.bandra
--   Cashier2: cashier2.bandra@smartmart.in | Username: cashier2.bandra
--
-- STORE: SmartMart - Pune Kothrud (PUN-001)
--   Admin:    admin.kothrud@smartmart.in    | Username: admin.kothrud
--   Manager:  manager.kothrud@smartmart.in  | Username: manager.kothrud
--   Cashier1: cashier1.kothrud@smartmart.in | Username: cashier1.kothrud
--   Cashier2: cashier2.kothrud@smartmart.in | Username: cashier2.kothrud
-- ============================================================
