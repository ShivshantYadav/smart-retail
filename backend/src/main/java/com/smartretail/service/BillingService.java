package com.smartretail.service;

import com.smartretail.model.*;
import com.smartretail.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class BillingService {

    private final BillRepository billRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final CouponRepository couponRepo;
    private final InventoryTransactionRepository invTxnRepo;
    private final EmailService emailService;
    private final WhatsAppService whatsAppService;
    private final QRCodeService qrService;

    @Value("${app.invoice.prefix:INV}")
    private String invoicePrefix;

    @Value("${app.loyalty.points-per-hundred:1}")
    private int pointsPerHundred;

    @Transactional
    public Bill createBill(Bill bill, List<Map<String, Object>> items, User cashier) {
        // Set invoice number
        bill.setInvoiceNumber(generateInvoiceNumber(bill.getStore().getCode()));
        bill.setCashier(cashier);
        bill.setStatus(Bill.BillStatus.PENDING);

        // Process items
        List<BillItem> billItems = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;

        for (Map<String, Object> itemMap : items) {
            Long productId = Long.parseLong(itemMap.get("productId").toString());
            int qty = Integer.parseInt(itemMap.get("quantity").toString());

            Product product = productRepo.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found: " + productId));

            if (product.getStockQuantity() < qty) {
                throw new RuntimeException("Insufficient stock for: " + product.getName());
            }

            BigDecimal price = product.getSellingPrice();
            BigDecimal discPct = product.getDiscountPercentage();
            BigDecimal discAmt = price.multiply(discPct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal effectivePrice = price.subtract(discAmt);
            BigDecimal lineTotal = effectivePrice.multiply(BigDecimal.valueOf(qty));
            BigDecimal gstAmt = lineTotal.multiply(product.getGstPercentage())
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            BillItem bi = BillItem.builder()
                .product(product)
                .productName(product.getName())
                .barcode(product.getBarcode())
                .quantity(qty)
                .unitPrice(price)
                .mrp(product.getMrp())
                .discountPct(discPct)
                .discountAmount(discAmt.multiply(BigDecimal.valueOf(qty)))
                .gstPercentage(product.getGstPercentage())
                .gstAmount(gstAmt)
                .totalAmount(lineTotal.add(gstAmt))
                .build();
            billItems.add(bi);

            subtotal = subtotal.add(lineTotal);
            totalGst = totalGst.add(gstAmt);

            // Deduct stock
            int before = product.getStockQuantity();
            product.setStockQuantity(before - qty);
            productRepo.save(product);

            // Inventory transaction
            InventoryTransaction txn = InventoryTransaction.builder()
                .product(product).store(bill.getStore())
                .type(InventoryTransaction.TxnType.OUT)
                .quantity(qty).beforeQty(before).afterQty(before - qty)
                .referenceType("BILL").notes("Sale")
                .build();
            invTxnRepo.save(txn);
        }

        // Coupon discount
        BigDecimal couponDisc = BigDecimal.ZERO;
        if (bill.getCouponCode() != null && !bill.getCouponCode().isBlank()) {
            Optional<Coupon> couponOpt = couponRepo.findByCode(bill.getCouponCode());
            if (couponOpt.isPresent()) {
                Coupon c = couponOpt.get();
                if (c.isActive() && subtotal.compareTo(c.getMinimumPurchase()) >= 0) {
                    if (c.getType() == Coupon.CouponType.PERCENT) {
                        couponDisc = subtotal.multiply(c.getValue()).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                        if (c.getMaximumDiscount() != null) couponDisc = couponDisc.min(c.getMaximumDiscount());
                    } else {
                        couponDisc = c.getValue();
                    }
                    c.setUsedCount(c.getUsedCount() + 1);
                    couponRepo.save(c);
                }
            }
        }

        // Loyalty points redemption
        BigDecimal loyaltyDisc = BigDecimal.ZERO;
        if (bill.getLoyaltyPointsRedeemed() != null && bill.getLoyaltyPointsRedeemed() > 0 && bill.getCustomer() != null) {
            Customer customer = bill.getCustomer();
            int redeemPoints = Math.min(bill.getLoyaltyPointsRedeemed(), customer.getLoyaltyPoints());
            loyaltyDisc = BigDecimal.valueOf(redeemPoints).multiply(BigDecimal.valueOf(0.5));
            bill.setLoyaltyPointsRedeemed(redeemPoints);
        }

        BigDecimal grandTotal = subtotal.add(totalGst).subtract(couponDisc).subtract(loyaltyDisc);
        grandTotal = grandTotal.max(BigDecimal.ZERO);

        // Loyalty points earned
        int pointsEarned = grandTotal.divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN)
            .multiply(BigDecimal.valueOf(pointsPerHundred)).intValue();

        bill.setSubtotal(subtotal);
        bill.setTotalGst(totalGst);
        bill.setCouponDiscount(couponDisc);
        bill.setLoyaltyDiscount(loyaltyDisc);
        bill.setGrandTotal(grandTotal);
        bill.setLoyaltyPointsEarned(pointsEarned);
        bill.setStatus(Bill.BillStatus.PAID);
        bill.setPaidAt(LocalDateTime.now());

        Bill saved = billRepo.save(bill);

        // Link items to bill
        for (BillItem bi : billItems) {
            bi.setBill(saved);
        }
        saved.setItems(billItems);
        billRepo.save(saved);

        // Update customer loyalty & stats
        if (saved.getCustomer() != null) {
            Customer customer = saved.getCustomer();
            customer.setTotalPurchases(customer.getTotalPurchases().add(grandTotal));
            customer.setTotalVisits(customer.getTotalVisits() + 1);
            customer.setLoyaltyPoints(customer.getLoyaltyPoints() - bill.getLoyaltyPointsRedeemed() + pointsEarned);
            customer.setLastVisit(LocalDate.now());
            updateCustomerTier(customer);
            customerRepo.save(customer);
        }

        return saved;
    }

    @Transactional
    public Bill sendReceipt(Long billId, boolean whatsapp, boolean email) {
        Bill bill = billRepo.findById(billId)
            .orElseThrow(() -> new RuntimeException("Bill not found"));

        if (whatsapp && bill.getCustomer() != null && bill.getCustomer().getPhone() != null) {
            boolean sent = whatsAppService.sendBillMessage(
                bill.getCustomer().getPhone(),
                bill.getStore().getName(),
                bill.getInvoiceNumber(),
                bill.getGrandTotal()
            );
            if (sent) {
                bill.setReceiptSentWhatsapp(true);
                bill.setWhatsappSentAt(LocalDateTime.now());
            }
        }

        if (email && bill.getCustomer() != null && bill.getCustomer().getEmail() != null) {
            // Build items HTML for email
            StringBuilder itemsHtml = new StringBuilder();
            itemsHtml.append("<tr style='background:#1a237e;color:white;'><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>");
            if (bill.getItems() != null) {
                for (BillItem item : bill.getItems()) {
                    itemsHtml.append("<tr><td>").append(item.getProductName())
                        .append("</td><td>").append(item.getQuantity())
                        .append("</td><td>₹").append(item.getUnitPrice())
                        .append("</td><td>₹").append(item.getTotalAmount()).append("</td></tr>");
                }
            }
            emailService.sendBillEmail(
                bill.getCustomer().getEmail(),
                bill.getCustomer().getName() != null ? bill.getCustomer().getName() : "Customer",
                bill.getInvoiceNumber(),
                bill.getStore().getName(),
                bill.getGrandTotal().toString(),
                itemsHtml.toString()
            );
            bill.setReceiptSentEmail(true);
        }

        return billRepo.save(bill);
    }

    private void updateCustomerTier(Customer customer) {
        BigDecimal purchases = customer.getTotalPurchases();
        if (purchases.compareTo(BigDecimal.valueOf(100000)) >= 0) {
            customer.setTier(Customer.CustomerTier.PLATINUM);
        } else if (purchases.compareTo(BigDecimal.valueOf(50000)) >= 0) {
            customer.setTier(Customer.CustomerTier.GOLD);
        } else if (purchases.compareTo(BigDecimal.valueOf(10000)) >= 0) {
            customer.setTier(Customer.CustomerTier.SILVER);
        } else {
            customer.setTier(Customer.CustomerTier.BRONZE);
        }
    }

    private String generateInvoiceNumber(String storeCode) {
        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String seq = String.format("%05d", System.currentTimeMillis() % 100000);
        return invoicePrefix + "-" + storeCode + "-" + date + "-" + seq;
    }
}
