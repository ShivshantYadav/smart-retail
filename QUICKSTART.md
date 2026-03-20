# SmartRetail PRO - Quick Start Guide

## Step 1: Database Setup
Open MySQL Workbench and run these files IN ORDER:
1. `database/schema.sql`
2. `database/seed-data.sql`

## Step 2: Start Backend
```
cd backend
mvn spring-boot:run
```
Wait for: `Started SmartRetailApplication`

## Step 3: Start Frontend
```
cd frontend
npm install
npm start
```
Opens: http://localhost:3000

## Step 4: Login
| Account | Username | Password |
|---------|----------|----------|
| Super Admin | superadmin | SmartRetail@2024 |
| Store Admin (Andheri) | admin.andheri | SmartRetail@2024 |
| Manager (Andheri) | manager.andheri | SmartRetail@2024 |
| Cashier 1 (Andheri) | cashier1.andheri | SmartRetail@2024 |
| Cashier 2 (Andheri) | cashier2.andheri | SmartRetail@2024 |
| Store Admin (Bandra) | admin.bandra | SmartRetail@2024 |
| Store Admin (Pune) | admin.kothrud | SmartRetail@2024 |

## Features Working
- Login with OTP password reset
- Dashboard with charts and stats
- POS Billing with QR scan
- Products with auto QR generation
- Inventory management
- Customer loyalty tiers
- Suppliers management
- Reports & Analytics
- Store management (Super Admin)
- WhatsApp receipt (configure token in application.properties)

## Create New Store (Super Admin)
1. Login as superadmin
2. Go to Stores → Create Store
3. Fill: name, code (unique e.g. MUM-003), email (unique)
4. System auto-creates 4 accounts + sends welcome emails

## POS Billing
1. Login as cashier1.andheri
2. Go to POS
3. Type product name in search OR scan barcode
4. Add customer phone (optional)
5. Apply coupon (WELCOME10, FLAT50, SAVE20, HOLIDAY100)
6. Select payment method
7. Click Charge → Print/WhatsApp receipt
