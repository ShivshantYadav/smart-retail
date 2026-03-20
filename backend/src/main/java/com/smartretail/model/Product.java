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
@Table(name = "products")
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String brand;
    private String category;

    @Column(unique = true)
    private String sku;

    @Column(unique = true)
    private String barcode;

    @Column(columnDefinition = "TEXT")
    private String qrCodeData;

    @Column(columnDefinition = "LONGTEXT")
    private String qrCodeImage;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Builder.Default
    private String unit = "PCS";

    private BigDecimal purchasePrice;

    @Column(nullable = false)
    private BigDecimal sellingPrice;

    private BigDecimal mrp;

    @Builder.Default
    private BigDecimal gstPercentage = new BigDecimal("18.00");

    private String hsnCode;

    @Builder.Default
    private Integer stockQuantity = 0;

    private LocalDate expiryDate;

    @Builder.Default private Integer reorderLevel    = 20;
    @Builder.Default private Integer reorderQuantity = 50;
    @Builder.Default private BigDecimal discountPercentage = BigDecimal.ZERO;

    private String imageUrl;
    private BigDecimal weight;

    @Builder.Default
    private String weightUnit = "KG";

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ProductStatus status = ProductStatus.ACTIVE;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "store_id")
    private Store store;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;

    @CreatedDate @Column(updatable = false) private LocalDateTime createdAt;
    @LastModifiedDate private LocalDateTime updatedAt;

    public enum ProductStatus { ACTIVE, INACTIVE, OUT_OF_STOCK, DISCONTINUED }
}
