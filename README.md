<<<<<<< HEAD
# smart-retail
=======
# 🏪 SmartRetail PRO — Enterprise POS System

> D-Mart grade Point-of-Sale, Inventory & Retail Management Platform  
> Built with **Spring Boot 3.2** + **React 18** + **MySQL**

---

## 🚀 Quick Start

### Option A — Docker (Recommended, zero config)
```bash
cd docker
docker-compose up -d
```
Then open: **http://localhost:3000**

### Option B — Manual Setup

**Prerequisites:** Java 17, Node 18+, MySQL 8

**1. Database**
```sql
mysql -u root -p < database/schema.sql
```

**2. Backend**
```bash
cd backend
# Edit src/main/resources/application.properties if needed
mvn spring-boot:run
# Runs on http://localhost:8080/api
```

**3. Frontend**
```bash
cd frontend
npm install
npm start
# Runs on http://localhost:3000
```

---

## 🔐 Login Credentials

> **Default password for ALL accounts:** `SmartRetail@2024`

| Role | Username | Email | Store |
|------|----------|-------|-------|
| **Super Admin** | `superadmin` | superadmin@smartmart.in | All Stores |
| **Store Admin** | `admin.andheri` | admin.andheri@smartmart.in | Andheri West |
| **Manager** | `manager.andheri` | manager.andheri@smartmart.in | Andheri West |
| **Cashier 1** | `cashier1.andheri` | cashier1.andheri@smartmart.in | Andheri West |
| **Cashier 2** | `cashier2.andheri` | cashier2.andheri@smartmart.in | Andheri West |
| **Store Admin** | `admin.bandra` | admin.bandra@smartmart.in | Bandra East |
| **Manager** | `manager.bandra` | manager.bandra@smartmart.in | Bandra East |
| **Cashier 1** | `cashier1.bandra` | cashier1.bandra@smartmart.in | Bandra East |
| **Cashier 2** | `cashier2.bandra` | cashier2.bandra@smartmart.in | Bandra East |
| **Store Admin** | `admin.kothrud` | admin.kothrud@smartmart.in | Pune Kothrud |
| **Manager** | `manager.kothrud` | manager.kothrud@smartmart.in | Pune Kothrud |
| **Cashier 1** | `cashier1.kothrud` | cashier1.kothrud@smartmart.in | Pune Kothrud |
| **Cashier 2** | `cashier2.kothrud` | cashier2.kothrud@smartmart.in | Pune Kothrud |

---

## ✨ Features

### 🔐 Security
- JWT authentication with access + refresh tokens
- 6-digit OTP via email (login, register, password reset)
- BCrypt-12 password hashing
- Role-based access control (SUPER_ADMIN → STORE_ADMIN → MANAGER → CASHIER)
- Spring Security filter chain

### 🏬 Multi-Store Management
- Create unlimited stores (Super Admin)
- Auto-generates 4 user accounts per store on creation
- Sends welcome email with credentials to each user
- Per-store product, billing & customer isolation

### 🛒 POS / Billing Terminal
- Real-time **QR code scanning** to add products to cart
- Product name/barcode search with live dropdown
- Coupon code validation with min-purchase and max-discount rules
- **Loyalty points** redemption (slider) + earning
- Split payment: Cash / Card / UPI / Wallet
- Auto change calculation for cash payments
- One-click bill creation with stock deduction
- **Print thermal receipt** (80mm printer compatible)
- **Send receipt via WhatsApp** (Meta Business API)
- **Send receipt via Email** (SMTP)

### 📦 Products
- Add product → **auto-generates QR code** (PNG with name, barcode, price label)
- Auto-generate SKU (brand+category+timestamp) if blank
- Auto-generate EAN-13 barcode if blank
- QR code viewer, download & regenerate
- Product image support
- GST configuration (0/5/12/18/28%), HSN codes
- Category, brand, unit, MRP, discount fields

### 🏪 Inventory
- Real-time stock tracking (deducted on every sale)
- Manual stock adjustments (IN/OUT/DAMAGE/RETURN)
- Low-stock alerts dashboard
- Expiry date tracking and alerts
- Full inventory transaction log with before/after quantities

### 👥 Customer Management
- Auto-create on first purchase by phone number
- Loyalty tiers: Bronze → Silver → Gold → Platinum
  - Bronze: < ₹10,000 | Silver: ₹10K–50K | Gold: ₹50K–1L | Platinum: ₹1L+
- Loyalty points: 1 point per ₹100, worth ₹0.50 each
- Full purchase history per customer
- Birthday / anniversary tracking

### 📈 Reports & Analytics
- Today's revenue, monthly revenue, total bills
- Average bill value
- Sales trend chart (7/14/30/90 days)
- Top products by revenue
- Payment method breakdown
- Customer tier distribution

### 🎟️ Coupons
- Percentage (%) or flat (₹) discount
- Minimum purchase requirements
- Maximum discount cap
- Per-customer usage limits
- Expiry date support

### 🚚 Suppliers
- Supplier database with GSTIN, contact, payment terms
- Credit limit tracking
- Category classification

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.2, Java 17 |
| Database | MySQL 8 (JPA/Hibernate) |
| Security | Spring Security + JWT + BCrypt |
| QR Codes | ZXing 3.5.3 |
| Email | Spring Mail (SMTP/Gmail) |
| WhatsApp | Meta Business API |
| PDF | iText 8 |
| Frontend | React 18, React Router 6 |
| Charts | Chart.js + react-chartjs-2 |
| UI | Custom CSS (no heavy framework) |
| Container | Docker + Nginx |

---

## ⚙️ Configuration

Edit `backend/src/main/resources/application.properties`:

```properties
# Database
spring.datasource.url=jdbc:mysql://localhost:3306/smartretail_pro
spring.datasource.username=root
spring.datasource.password=your_password

# Email (Gmail example)
spring.mail.username=your-gmail@gmail.com
spring.mail.password=your-app-password  # Use App Password, not Gmail password

# WhatsApp (Meta Business API)
app.whatsapp.enabled=true
app.whatsapp.token=your_permanent_token
app.whatsapp.phone-id=your_phone_number_id

# UPI
app.upi.merchant-vpa=yourstore@upi
```

---

## 📁 Project Structure

```
smartretail-pro/
├── database/
│   └── schema.sql              # Full MySQL schema + seed data
├── backend/
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/main/java/com/smartretail/
│       ├── SmartRetailApplication.java
│       ├── model/Entities.java       # 12 JPA entities
│       ├── repository/Repositories.java
│       ├── service/
│       │   ├── AuthService.java      # OTP + JWT auth
│       │   ├── Services.java         # Email, WhatsApp, Billing, Products
│       │   └── QRCodeService.java    # QR generation with labels
│       ├── controller/Controllers.java  # All REST endpoints
│       └── config/SecurityConfig.java
├── frontend/
│   ├── package.json
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/
│       ├── App.jsx
│       ├── services/api.js
│       ├── context/AuthContext.jsx
│       ├── components/
│       │   ├── Sidebar/
│       │   ├── Header/
│       │   ├── Layout/
│       │   └── PrintBill/
│       └── pages/
│           ├── Login/         # OTP login + forgot password
│           ├── Dashboard/     # Revenue + charts + alerts
│           ├── POS/           # QR-scan billing terminal
│           ├── Products/      # QR generation + management
│           ├── Billing/       # Bills history + WhatsApp
│           ├── Customers/     # Loyalty tiers
│           ├── Inventory/     # Stock adjustments
│           ├── Suppliers/
│           ├── Reports/       # Analytics
│           ├── Settings/      # OTP password change
│           └── StoreManagement/  # Multi-store (Super Admin)
└── docker/
    └── docker-compose.yml
```

---

## 📞 Support

Built as a production-ready retail POS. For WhatsApp integration, create a Meta Business account at https://developers.facebook.com and get a permanent token.
>>>>>>> fd4cd8a7 (Initial commit)
