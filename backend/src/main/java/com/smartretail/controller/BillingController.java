package com.smartretail.controller;

import com.smartretail.model.*;
import com.smartretail.repository.*;
import com.smartretail.service.*;
import com.smartretail.security.JwtUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

// ============================================================
//  BILLING CONTROLLER
// ============================================================
@RestController
@RequestMapping("/billing")
@RequiredArgsConstructor
public class BillingController {

    private final BillingService billingService;
    private final BillRepository billRepo;
    private final CustomerRepository customerRepo;
    private final StoreRepository storeRepo;
    private final UserRepository userRepo;
    private final CouponRepository couponRepo;

    @PostMapping("/create")
    public ResponseEntity<?> createBill(@RequestBody Map<String, Object> req,
                                         @AuthenticationPrincipal UserDetails ud) {
        try {
            User cashier = userRepo.findByUsername(ud.getUsername()).orElseThrow();
            Long storeId = Long.parseLong(req.get("storeId").toString());
            Store store = storeRepo.findById(storeId).orElseThrow();

            Bill bill = Bill.builder().store(store).build();

            // Attach customer if provided
            if (req.get("customerId") != null) {
                customerRepo.findById(Long.parseLong(req.get("customerId").toString()))
                    .ifPresent(bill::setCustomer);
            }

            // Payment details
            bill.setPaymentMethod(Bill.PaymentMethod.valueOf(
                req.getOrDefault("paymentMethod", "CASH").toString()));
            if (req.get("amountPaid") != null)
                bill.setAmountPaid(new BigDecimal(req.get("amountPaid").toString()));
            if (req.get("couponCode") != null)
                bill.setCouponCode(req.get("couponCode").toString());
            if (req.get("loyaltyPointsRedeemed") != null)
                bill.setLoyaltyPointsRedeemed(Integer.parseInt(req.get("loyaltyPointsRedeemed").toString()));
            if (req.get("upiTransactionId") != null)
                bill.setUpiTransactionId(req.get("upiTransactionId").toString());

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> items = (List<Map<String, Object>>) req.get("items");

            Bill saved = billingService.createBill(bill, items, cashier);

            // Auto-send receipt
            boolean sendWA = Boolean.parseBoolean(req.getOrDefault("sendWhatsapp", "false").toString());
            boolean sendEmail = Boolean.parseBoolean(req.getOrDefault("sendEmail", "false").toString());
            if (sendWA || sendEmail) {
                billingService.sendReceipt(saved.getId(), sendWA, sendEmail);
            }

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/store/{storeId}")
    public ResponseEntity<?> getBills(@PathVariable Long storeId,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(billRepo.findByStoreIdOrderByCreatedAtDesc(storeId, PageRequest.of(page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getBill(@PathVariable Long id) {
        return billRepo.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/invoice/{invoiceNumber}")
    public ResponseEntity<?> getBillByInvoice(@PathVariable String invoiceNumber) {
        return billRepo.findByInvoiceNumber(invoiceNumber)
            .map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/send-receipt")
    public ResponseEntity<?> sendReceipt(@PathVariable Long id, @RequestBody Map<String, Boolean> req) {
        Bill updated = billingService.sendReceipt(
            id,
            Boolean.TRUE.equals(req.get("whatsapp")),
            Boolean.TRUE.equals(req.get("email"))
        );
        return ResponseEntity.ok(Map.of(
            "whatsappSent", updated.isReceiptSentWhatsapp(),
            "emailSent", updated.isReceiptSentEmail()
        ));
    }

    @PostMapping("/validate-coupon")
    public ResponseEntity<?> validateCoupon(@RequestBody Map<String, Object> req) {
        String code = req.get("code").toString();
        BigDecimal total = new BigDecimal(req.get("total").toString());
        Long storeId = Long.parseLong(req.get("storeId").toString());

        return couponRepo.findByCode(code)
            .filter(c -> c.isActive() && c.getStore().getId().equals(storeId))
            .filter(c -> c.getExpiryDate() == null || !c.getExpiryDate().isBefore(java.time.LocalDate.now()))
            .filter(c -> total.compareTo(c.getMinimumPurchase()) >= 0)
            .map(c -> {
                BigDecimal disc;
                if (c.getType() == Coupon.CouponType.PERCENT) {
                    disc = total.multiply(c.getValue()).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
                    if (c.getMaximumDiscount() != null) disc = disc.min(c.getMaximumDiscount());
                } else {
                    disc = c.getValue();
                }
                return ResponseEntity.ok((Object) Map.of(
                    "valid", true, "discount", disc, "type", c.getType(), "value", c.getValue(), "description", c.getDescription() != null ? c.getDescription() : ""));
            })
            .orElse(ResponseEntity.ok(Map.of("valid", false, "error", "Invalid or expired coupon")));
    }

    @GetMapping("/store/{storeId}/dashboard")
    public ResponseEntity<?> getDashboard(@PathVariable Long storeId) {
        BigDecimal todayRevenue = billRepo.getTodayRevenue(storeId);
        BigDecimal monthlyRevenue = billRepo.getMonthlyRevenue(storeId);
        long todayBills = billRepo.getTodayBillCount(storeId);

        return ResponseEntity.ok(Map.of(
            "todayRevenue", todayRevenue,
            "monthlyRevenue", monthlyRevenue,
            "todayBills", todayBills
        ));
    }
}
