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
//  INVENTORY CONTROLLER
// ============================================================
@RestController
@RequestMapping("/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryTransactionRepository invRepo;
    private final ProductRepository productRepo;
    private final UserRepository userRepo;

    @GetMapping("/store/{storeId}")
    public ResponseEntity<?> getTransactions(@PathVariable Long storeId,
                                              @RequestParam(defaultValue = "0") int page) {
        return ResponseEntity.ok(invRepo.findByStoreIdOrderByCreatedAtDesc(storeId, PageRequest.of(page, 50)));
    }

    @PostMapping("/adjust")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','STORE_ADMIN','MANAGER','INVENTORY_MANAGER')")
    public ResponseEntity<?> adjustStock(@RequestBody Map<String, Object> req,
                                          @AuthenticationPrincipal UserDetails ud) {
        Long productId = Long.parseLong(req.get("productId").toString());
        int qty = Integer.parseInt(req.get("quantity").toString());
        String type = req.getOrDefault("type", "ADJUSTMENT").toString();

        Product p = productRepo.findById(productId).orElseThrow();
        User user = userRepo.findByUsername(ud.getUsername()).orElse(null);
        int before = p.getStockQuantity();
        int after = before + qty;
        p.setStockQuantity(Math.max(0, after));
        productRepo.save(p);

        InventoryTransaction txn = InventoryTransaction.builder()
            .product(p).store(p.getStore())
            .type(InventoryTransaction.TxnType.valueOf(type))
            .quantity(qty).beforeQty(before).afterQty(p.getStockQuantity())
            .referenceType("MANUAL")
            .notes(req.getOrDefault("notes", "").toString())
            .createdBy(user)
            .build();
        invRepo.save(txn);

        return ResponseEntity.ok(Map.of("newQuantity", p.getStockQuantity(), "transaction", txn));
    }
}
