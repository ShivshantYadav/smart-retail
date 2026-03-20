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
//  SUPPLIER CONTROLLER
// ============================================================
@RestController
@RequestMapping("/suppliers")
@RequiredArgsConstructor
public class SupplierController {

    private final SupplierRepository supplierRepo;
    private final StoreRepository storeRepo;

    @GetMapping("/store/{storeId}")
    public ResponseEntity<?> getSuppliers(@PathVariable Long storeId) {
        return ResponseEntity.ok(supplierRepo.findByStoreId(storeId));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','STORE_ADMIN','MANAGER')")
    public ResponseEntity<?> createSupplier(@RequestBody Map<String, Object> req) {
        Store store = storeRepo.findById(Long.parseLong(req.get("storeId").toString())).orElseThrow();
        Supplier s = Supplier.builder()
            .name(req.get("name").toString())
            .contactPerson(req.getOrDefault("contactPerson", "").toString())
            .phone(req.getOrDefault("phone", "").toString())
            .email(req.getOrDefault("email", "").toString())
            .gstin(req.getOrDefault("gstin", "").toString())
            .address(req.getOrDefault("address", "").toString())
            .city(req.getOrDefault("city", "").toString())
            .category(req.getOrDefault("category", "").toString())
            .paymentTerms(req.getOrDefault("paymentTerms", "NET30").toString())
            .status(Supplier.SupplierStatus.ACTIVE)
            .store(store)
            .build();
        return ResponseEntity.ok(supplierRepo.save(s));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','STORE_ADMIN','MANAGER')")
    public ResponseEntity<?> updateSupplier(@PathVariable Long id, @RequestBody Supplier updated) {
        return supplierRepo.findById(id).map(s -> {
            s.setName(updated.getName());
            s.setContactPerson(updated.getContactPerson());
            s.setPhone(updated.getPhone());
            s.setEmail(updated.getEmail());
            s.setStatus(updated.getStatus());
            return ResponseEntity.ok(supplierRepo.save(s));
        }).orElse(ResponseEntity.notFound().build());
    }
}
