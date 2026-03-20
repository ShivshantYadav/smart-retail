package com.smartretail.controller;

import com.smartretail.model.OtpVerification;
import com.smartretail.model.User;
import com.smartretail.repository.UserRepository;
import com.smartretail.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepo;

    // ---- TEMPORARY: generates hash + auto-updates superadmin password ----
    // Visit: http://localhost:8080/api/auth/fix-password
    // After login works, DELETE this endpoint
    @GetMapping("/fix-password")
    public ResponseEntity<?> fixPassword() {
        try {
            BCryptPasswordEncoder enc = new BCryptPasswordEncoder(10);
            String password = "SmartRetail@2024";
            String hash = enc.encode(password);
            boolean matches = enc.matches(password, hash);

            // Auto-update ALL users in DB
            userRepo.findAll().forEach(user -> {
                user.setPassword(hash);
                userRepo.save(user);
            });

            return ResponseEntity.ok(Map.of(
                "hash", hash,
                "matches", matches,
                "message", "All user passwords updated! Now login with SmartRetail@2024"
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
    // ---- END TEMPORARY ----

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req) {
        try {
            String username = req.get("username");
            String password = req.get("password");
            if (username == null || password == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Username and password required"));
            }
            Map<String, Object> result = authService.login(username, password);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Login failed for {}: {}", req.get("username"), e.getMessage());
            return ResponseEntity.status(401).body(Map.of("error", "Invalid username or password"));
        }
    }

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody Map<String, String> req) {
        try {
            String purpose = req.getOrDefault("purpose", "LOGIN");
            authService.sendOtp(req.get("email"), OtpVerification.OtpPurpose.valueOf(purpose));
            return ResponseEntity.ok(Map.of("message", "OTP sent successfully"));
        } catch (Exception e) {
            log.error("Send OTP failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> req) {
        try {
            boolean verified = authService.verifyOtp(
                    req.get("email"), req.get("otp"),
                    OtpVerification.OtpPurpose.valueOf(req.getOrDefault("purpose", "LOGIN")));
            if (verified) return ResponseEntity.ok(Map.of("verified", true));
            return ResponseEntity.badRequest().body(Map.of("verified", false, "error", "Invalid or expired OTP"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> req) {
        try {
            authService.sendOtp(req.get("email"), OtpVerification.OtpPurpose.RESET_PASSWORD);
            return ResponseEntity.ok(Map.of("message", "OTP sent to email"));
        } catch (Exception e) {
            log.error("Forgot password failed: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> req) {
        try {
            authService.resetPassword(req.get("email"), req.get("otp"), req.get("newPassword"));
            return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@AuthenticationPrincipal UserDetails ud) {
        try {
            User user = userRepo.findByUsername(ud.getUsername())
                    .orElseThrow(() -> new RuntimeException("User not found"));
            Map<String, Object> result = new HashMap<>();
            result.put("id",        user.getId());
            result.put("username",  user.getUsername());
            result.put("name",      user.getName());
            result.put("email",     user.getEmail() != null ? user.getEmail() : "");
            result.put("phone",     user.getPhone() != null ? user.getPhone() : "");
            result.put("role",      user.getRole().name());
            result.put("storeId",   user.getStore() != null ? user.getStore().getId() : null);
            result.put("storeName", user.getStore() != null ? user.getStore().getName() : null);
            result.put("storeCode", user.getStore() != null ? user.getStore().getCode() : null);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Not authenticated"));
        }
    }
}
