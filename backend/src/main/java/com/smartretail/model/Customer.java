package com.smartretail.model;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "customers")
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(unique = true, nullable = false)
    private String phone;

    private String email;
    private String city;
    private String state;
    private String pincode;
    private String gender;

    @Builder.Default private Integer loyaltyPoints  = 0;
    @Builder.Default private BigDecimal totalPurchases = BigDecimal.ZERO;
    @Builder.Default private Integer totalVisits    = 0;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private CustomerTier tier = CustomerTier.BRONZE;

    private LocalDate birthDate;
    private LocalDate anniversaryDate;
    private LocalDate lastVisit;
    private String gstin;
    private String notes;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "store_id")
    private Store store;

    @CreatedDate @Column(updatable = false) private LocalDateTime createdAt;
    @LastModifiedDate private LocalDateTime updatedAt;

    public enum CustomerTier { BRONZE, SILVER, GOLD, PLATINUM }
}
