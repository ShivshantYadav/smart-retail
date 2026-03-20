package com.smartretail.controller;

import com.smartretail.model.*;
import com.smartretail.repository.*;
import com.smartretail.service.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/stores")
@RequiredArgsConstructor
@Slf4j
public class StoreController {

    private final StoreRepository storeRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final EmailService emailService;

    @GetMapping
    public ResponseEntity<?> getAllStores() {
        try {
            return ResponseEntity.ok(storeRepo.findAll());
        } catch (Exception e) {
            log.error("Get stores error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getStore(@PathVariable Long id) {
        return storeRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<?> createStore(@RequestBody Map<String, Object> req) {
        try {
            String code  = req.getOrDefault("code", "").toString().toUpperCase().trim();
            String name  = req.getOrDefault("name", "").toString().trim();
            String email = req.getOrDefault("email", "").toString().trim();

            if (name.isBlank()) return ResponseEntity.badRequest().body(Map.of("error", "Store name is required"));
            if (code.isBlank()) return ResponseEntity.badRequest().body(Map.of("error", "Store code is required"));

            if (storeRepo.findByCode(code).isPresent())
                return ResponseEntity.badRequest().body(Map.of("error", "Store code '" + code + "' already exists"));

            if (!email.isBlank() && storeRepo.findByEmail(email).isPresent())
                return ResponseEntity.badRequest().body(Map.of("error", "Email '" + email + "' already in use"));

            Store store = new Store();
            store.setName(name);
            store.setCode(code);
            store.setGstNumber(req.getOrDefault("gstNumber", "").toString());
            store.setAddress(req.getOrDefault("address", "").toString());
            store.setCity(req.getOrDefault("city", "").toString());
            store.setState(req.getOrDefault("state", "").toString());
            store.setPincode(req.getOrDefault("pincode", "").toString());
            store.setPhone(req.getOrDefault("phone", "").toString());
            store.setEmail(email.isBlank() ? null : email);
            store.setStatus(Store.StoreStatus.ACTIVE);
            try {
                store.setPlan(Store.SubscriptionPlan.valueOf(
                    req.getOrDefault("plan","PROFESSIONAL").toString()));
            } catch (Exception e) {
                store.setPlan(Store.SubscriptionPlan.PROFESSIONAL);
            }

            store = storeRepo.save(store);
            log.info("Store saved: id={} code={}", store.getId(), store.getCode());

            List<Map<String, String>> createdUsers = createDefaultUsers(store);
            log.info("Users created: {}", createdUsers.size());

            return ResponseEntity.ok(Map.of("store", store, "users", createdUsers));

        } catch (Exception e) {
            log.error("Create store error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateStore(@PathVariable Long id, @RequestBody Map<String, Object> req) {
        return storeRepo.findById(id).map(store -> {
            if (req.get("name") != null)     store.setName(req.get("name").toString());
            if (req.get("gstNumber") != null) store.setGstNumber(req.get("gstNumber").toString());
            if (req.get("address") != null)  store.setAddress(req.get("address").toString());
            if (req.get("city") != null)     store.setCity(req.get("city").toString());
            if (req.get("state") != null)    store.setState(req.get("state").toString());
            if (req.get("pincode") != null)  store.setPincode(req.get("pincode").toString());
            if (req.get("phone") != null)    store.setPhone(req.get("phone").toString());
            return ResponseEntity.ok(storeRepo.save(store));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/users")
    public ResponseEntity<?> getStoreUsers(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(userRepo.findByStoreId(id));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/users")
    public ResponseEntity<?> createUser(@PathVariable Long id,
                                         @RequestBody Map<String, Object> req) {
        try {
            Store store = storeRepo.findById(id)
                    .orElseThrow(() -> new RuntimeException("Store not found"));
            String username = req.get("username").toString().trim();
            String rawPwd   = req.getOrDefault("password", "SmartRetail@2024").toString();
            String email    = req.getOrDefault("email", "").toString().trim();

            if (userRepo.existsByUsername(username))
                return ResponseEntity.badRequest().body(Map.of("error", "Username already exists"));

            User user = buildUser(username, email.isBlank() ? null : email,
                    req.getOrDefault("name", username).toString(),
                    req.getOrDefault("phone", "").toString(),
                    User.UserRole.valueOf(req.get("role").toString()),
                    rawPwd, store);
            userRepo.save(user);

            if (!email.isBlank())
                emailService.sendWelcomeEmail(email, user.getName(), username,
                        rawPwd, store.getName(), user.getRole().name());

            return ResponseEntity.ok(Map.of(
                "message", "User created",
                "username", username,
                "email",    email,
                "password", rawPwd,
                "role",     user.getRole().name()
            ));
        } catch (Exception e) {
            log.error("Create user error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    private List<Map<String, String>> createDefaultUsers(Store store) {
        List<Map<String, String>> created = new ArrayList<>();
        String prefix = store.getCode().toLowerCase().replaceAll("[^a-z0-9]", "");
        String pwd = "SmartRetail@2024";

        Object[][] defaults = {
            { prefix + ".admin",    "Store Admin",   User.UserRole.STORE_ADMIN },
            { prefix + ".manager",  "Store Manager", User.UserRole.MANAGER },
            { prefix + ".cashier1", "Cashier One",   User.UserRole.CASHIER },
            { prefix + ".cashier2", "Cashier Two",   User.UserRole.CASHIER }
        };

        for (Object[] u : defaults) {
            String username = u[0].toString();
            String uname    = u[1].toString();
            User.UserRole role = (User.UserRole) u[2];
            String email = username + "@smartmart.in";

            // Ensure unique username
            String finalUsername = username;
            if (userRepo.existsByUsername(username)) {
                finalUsername = username + store.getId();
                email = finalUsername + "@smartmart.in";
            }

            try {
                User user = buildUser(finalUsername, email, uname, "", role, pwd, store);
                userRepo.save(user);
                log.info("Created user: {} ({})", finalUsername, role);

                try {
                    emailService.sendWelcomeEmail(email, uname, finalUsername,
                            pwd, store.getName(), role.name());
                } catch (Exception ex) {
                    log.warn("Email failed for {}: {}", email, ex.getMessage());
                }

                Map<String, String> info = new HashMap<>();
                info.put("username", finalUsername);
                info.put("email",    email);
                info.put("role",     role.name());
                info.put("password", pwd);
                created.add(info);

            } catch (Exception e) {
                log.error("Failed to create user {}: {}", finalUsername, e.getMessage(), e);
            }
        }
        return created;
    }

    private User buildUser(String username, String email, String name,
                            String phone, User.UserRole role,
                            String rawPassword, Store store) {
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setName(name);
        user.setPhone(phone != null ? phone : "");
        user.setRole(role);
        user.setPassword(encoder.encode(rawPassword));
        user.setStore(store);
        user.setActive(true);
        user.setEmailVerified(true);
        user.setPhoneVerified(false);
        return user;
    }
}
