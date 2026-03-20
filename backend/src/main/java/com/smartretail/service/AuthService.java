package com.smartretail.service;

import com.smartretail.model.OtpVerification;
import com.smartretail.model.User;
import com.smartretail.repository.OtpRepository;
import com.smartretail.repository.UserRepository;
import com.smartretail.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepo;
    private final OtpRepository otpRepo;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authManager;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Value("${app.otp.expiry-minutes:10}")
    private int otpExpiryMinutes;

    @Value("${app.otp.length:6}")
    private int otpLength;

    /** Standard login — returns JWT tokens */
    public Map<String, Object> login(String username, String password) {
        // Authenticate
        authManager.authenticate(
                new UsernamePasswordAuthenticationToken(username, password));

        // Load user
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Update last login
        try {
            user.setLastLogin(LocalDateTime.now());
            userRepo.save(user);
        } catch (Exception e) {
            log.warn("Could not update last login: {}", e.getMessage());
        }

        // Build JWT claims
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", user.getRole().name());
        claims.put("name", user.getName());
        if (user.getStore() != null) {
            claims.put("storeId", user.getStore().getId());
        } else {
            claims.put("storeId", 0);
        }

        String accessToken  = jwtUtil.generateToken(username, claims);
        String refreshToken = jwtUtil.generateRefreshToken(username);

        // Build response
        Map<String, Object> userMap = new HashMap<>();
        userMap.put("id",        user.getId());
        userMap.put("username",  user.getUsername());
        userMap.put("name",      user.getName());
        userMap.put("email",     user.getEmail() != null ? user.getEmail() : "");
        userMap.put("role",      user.getRole().name());
        userMap.put("storeId",   user.getStore() != null ? user.getStore().getId() : null);
        userMap.put("storeName", user.getStore() != null ? user.getStore().getName() : null);
        userMap.put("storeCode", user.getStore() != null ? user.getStore().getCode() : null);

        Map<String, Object> response = new HashMap<>();
        response.put("accessToken",  accessToken);
        response.put("refreshToken", refreshToken);
        response.put("user",         userMap);

        return response;
    }

    /** Send OTP to email */
    @Transactional
    public void sendOtp(String email, OtpVerification.OtpPurpose purpose) {
        String otp = generateOtp();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(otpExpiryMinutes);

        try {
            otpRepo.deleteByIdentifierAndPurpose(email, purpose);
        } catch (Exception e) {
            log.warn("Could not delete old OTPs: {}", e.getMessage());
        }

        OtpVerification otpRecord = OtpVerification.builder()
                .identifier(email)
                .otpCode(passwordEncoder.encode(otp))
                .type(OtpVerification.OtpType.EMAIL)
                .purpose(purpose)
                .verified(false)
                .attempts(0)
                .expiresAt(expiresAt)
                .build();
        otpRepo.save(otpRecord);

        // Send email — non-blocking, errors are swallowed in EmailService
        emailService.sendOtpEmail(email, otp, purpose.name());
        log.info("OTP sent to {} for purpose {}", email, purpose);
    }

    /** Verify OTP */
    @Transactional
    public boolean verifyOtp(String email, String otp, OtpVerification.OtpPurpose purpose) {
        Optional<OtpVerification> otpOpt = otpRepo
                .findTopByIdentifierAndPurposeAndVerifiedFalseOrderByCreatedAtDesc(email, purpose);

        if (otpOpt.isEmpty()) return false;
        OtpVerification record = otpOpt.get();

        if (record.getExpiresAt().isBefore(LocalDateTime.now())) return false;
        if (record.getAttempts() >= 5) return false;

        record.setAttempts(record.getAttempts() + 1);

        if (passwordEncoder.matches(otp, record.getOtpCode())) {
            record.setVerified(true);
            otpRepo.save(record);
            return true;
        }

        otpRepo.save(record);
        return false;
    }

    /** Reset password with OTP */
    @Transactional
    public void resetPassword(String email, String otp, String newPassword) {
        if (!verifyOtp(email, otp, OtpVerification.OtpPurpose.RESET_PASSWORD)) {
            throw new RuntimeException("Invalid or expired OTP");
        }
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setPasswordChangedAt(LocalDateTime.now());
        userRepo.save(user);
    }

    /** Register new store user */
    @Transactional
    public User registerUser(User user, String rawPassword) {
        if (userRepo.existsByUsername(user.getUsername())) {
            throw new RuntimeException("Username already exists: " + user.getUsername());
        }
        if (user.getEmail() != null && userRepo.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Email already exists: " + user.getEmail());
        }
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setEmailVerified(true);
        return userRepo.save(user);
    }

    private String generateOtp() {
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < otpLength; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }
}
