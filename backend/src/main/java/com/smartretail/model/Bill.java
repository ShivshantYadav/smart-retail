package com.smartretail.model;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "bills")
@EntityListeners(AuditingEntityListener.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String invoiceNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "cashier_id")
    private User cashier;

    private BigDecimal subtotal;
    private BigDecimal totalGst;

    @Builder.Default private BigDecimal discountAmount   = BigDecimal.ZERO;
    @Builder.Default private BigDecimal loyaltyDiscount  = BigDecimal.ZERO;
    @Builder.Default private BigDecimal couponDiscount   = BigDecimal.ZERO;

    private BigDecimal grandTotal;
    private BigDecimal amountPaid;

    @Builder.Default private BigDecimal changeAmount = BigDecimal.ZERO;

    private String couponCode;

    @Builder.Default private Integer loyaltyPointsRedeemed = 0;
    @Builder.Default private Integer loyaltyPointsEarned   = 0;

    @Enumerated(EnumType.STRING)
    private PaymentMethod paymentMethod;

    @Column(columnDefinition = "JSON")
    private String paymentDetails;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private BillStatus status = BillStatus.PENDING;

    private String upiTransactionId;
    private String notes;
    private LocalDateTime paidAt;

    @Builder.Default private boolean receiptSentWhatsapp = false;
    @Builder.Default private boolean receiptSentEmail    = false;
    private LocalDateTime whatsappSentAt;
    private LocalDateTime printedAt;

    // Use EAGER so items serialize correctly
    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<BillItem> items;

    @CreatedDate @Column(updatable = false) private LocalDateTime createdAt;
    @LastModifiedDate private LocalDateTime updatedAt;

    public enum PaymentMethod { CASH, CARD, UPI, SPLIT, WALLET }
    public enum BillStatus    { PENDING, PAID, CANCELLED, REFUNDED, HOLD }
}
