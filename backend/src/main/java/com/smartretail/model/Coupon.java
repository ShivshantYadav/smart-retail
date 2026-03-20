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
//  COUPON
// ============================================================
@Entity @Table(name = "coupons")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Coupon {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(unique = true, nullable = false) private String code;
    private String description;
    @Enumerated(EnumType.STRING) private CouponType type;
    private BigDecimal value;
    @Builder.Default private BigDecimal minimumPurchase = BigDecimal.ZERO;
    private BigDecimal maximumDiscount;
    private Integer totalLimit;
    @Builder.Default private Integer perCustomerLimit = 1;
    @Builder.Default private Integer usedCount = 0;
    private LocalDate validFrom;
    private LocalDate expiryDate;
    @Builder.Default private boolean active = true;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "store_id") private Store store;
    @Column(updatable = false) private LocalDateTime createdAt;
    @PrePersist void prePersist() { this.createdAt = LocalDateTime.now(); }

    public enum CouponType { PERCENT, FLAT }
}
