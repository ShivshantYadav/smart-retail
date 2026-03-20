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
//  CUSTOMER CONTROLLER
// ============================================================
@RestController
@RequestMapping("/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerRepository customerRepo;
    private final BillRepository billRepo;
    private final StoreRepository storeRepo;

    @GetMapping("/store/{storeId}")
    public ResponseEntity<?> getCustomers(@PathVariable Long storeId,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size,
                                           @RequestParam(required = false) String q) {
        if (q != null && !q.isBlank()) {
            return ResponseEntity.ok(customerRepo.search(storeId, q));
        }
        return ResponseEntity.ok(customerRepo.findByStoreId(storeId, PageRequest.of(page, size)));
    }

    @GetMapping("/phone/{phone}")
    public ResponseEntity<?> getByPhone(@PathVariable String phone) {
        return customerRepo.findByPhone(phone)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createOrUpdateCustomer(@RequestBody Map<String, Object> req) {
        String phone = req.get("phone").toString();
        Long storeId = Long.parseLong(req.get("storeId").toString());

        Customer customer = customerRepo.findByPhone(phone).orElse(
            Customer.builder()
                .phone(phone)
                .store(Store.builder().id(storeId).build())
                .build()
        );

        if (req.get("name") != null) customer.setName(req.get("name").toString());
        if (req.get("email") != null) customer.setEmail(req.get("email").toString());
        if (req.get("city") != null) customer.setCity(req.get("city").toString());
        if (req.get("gender") != null) customer.setGender(req.get("gender").toString());

        return ResponseEntity.ok(customerRepo.save(customer));
    }

    @GetMapping("/{id}/bills")
    public ResponseEntity<?> getCustomerBills(@PathVariable Long id) {
        return ResponseEntity.ok(billRepo.findByCustomerIdOrderByCreatedAtDesc(id));
    }

    @GetMapping("/store/{storeId}/stats")
    public ResponseEntity<?> getStats(@PathVariable Long storeId) {
        return ResponseEntity.ok(Map.of(
            "total", customerRepo.findByStoreId(storeId).size(),
            "bronze", customerRepo.countByStoreAndTier(storeId, Customer.CustomerTier.BRONZE),
            "silver", customerRepo.countByStoreAndTier(storeId, Customer.CustomerTier.SILVER),
            "gold", customerRepo.countByStoreAndTier(storeId, Customer.CustomerTier.GOLD),
            "platinum", customerRepo.countByStoreAndTier(storeId, Customer.CustomerTier.PLATINUM)
        ));
    }
}
