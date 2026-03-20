package com.smartretail.model;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

// ============================================================
//  OTP VERIFICATION
// ============================================================
@Entity @Table(name = "otp_verifications")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OtpVerification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String identifier;
    @Column(nullable = false) private String otpCode;
    @Enumerated(EnumType.STRING) private OtpType type;
    @Enumerated(EnumType.STRING) private OtpPurpose purpose;
    @Builder.Default private boolean verified = false;
    @Builder.Default private int attempts = 0;
    private LocalDateTime expiresAt;
    @Column(updatable = false) private LocalDateTime createdAt;
    @PrePersist void prePersist() { this.createdAt = LocalDateTime.now(); }

    public enum OtpType { EMAIL, PHONE }
    public enum OtpPurpose { REGISTER, LOGIN, RESET_PASSWORD }
}
