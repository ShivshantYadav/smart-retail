package com.smartretail.model;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "stores")
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Store {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(unique = true, nullable = false)
    private String code;

    private String gstNumber;
    private String address;
    private String city;
    private String state;
    private String pincode;
    private String phone;

    @Column(unique = true)
    private String email;

    private String logoUrl;
    private String website;
    private LocalTime openingTime;
    private LocalTime closingTime;

    @Builder.Default
    private String currency = "INR";

    @Builder.Default
    private Boolean taxInclusive = false;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private StoreStatus status = StoreStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private SubscriptionPlan plan = SubscriptionPlan.PROFESSIONAL;

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    // NOTE: Removed @OneToMany collections (users, products)
    // They caused LazyInitializationException during JSON serialization.
    // Use repositories directly to fetch related data when needed.

    public enum StoreStatus { ACTIVE, INACTIVE, SUSPENDED }
    public enum SubscriptionPlan { STARTER, PROFESSIONAL, ENTERPRISE }
}
