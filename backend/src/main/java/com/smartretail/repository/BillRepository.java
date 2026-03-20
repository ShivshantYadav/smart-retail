package com.smartretail.repository;

import com.smartretail.model.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {
    Optional<Bill> findByInvoiceNumber(String invoiceNumber);
    List<Bill> findByStoreIdOrderByCreatedAtDesc(Long storeId);
    Page<Bill> findByStoreIdOrderByCreatedAtDesc(Long storeId, Pageable pageable);
    List<Bill> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    @Query("SELECT b FROM Bill b WHERE b.store.id = :storeId AND b.createdAt BETWEEN :from AND :to")
    List<Bill> findByStoreAndDateRange(@Param("storeId") Long storeId,
                                       @Param("from") LocalDateTime from,
                                       @Param("to") LocalDateTime to);

    @Query("SELECT COALESCE(SUM(b.grandTotal),0) FROM Bill b WHERE b.store.id = :storeId " +
           "AND b.status = 'PAID' AND DATE(b.createdAt) = CURRENT_DATE")
    BigDecimal getTodayRevenue(@Param("storeId") Long storeId);

    @Query("SELECT COALESCE(SUM(b.grandTotal),0) FROM Bill b WHERE b.store.id = :storeId " +
           "AND b.status = 'PAID' AND MONTH(b.createdAt) = MONTH(CURRENT_DATE) AND YEAR(b.createdAt) = YEAR(CURRENT_DATE)")
    BigDecimal getMonthlyRevenue(@Param("storeId") Long storeId);

    @Query("SELECT COUNT(b) FROM Bill b WHERE b.store.id = :storeId AND b.status = 'PAID' AND DATE(b.createdAt) = CURRENT_DATE")
    long getTodayBillCount(@Param("storeId") Long storeId);

    @Query("SELECT b.paymentMethod, COUNT(b), SUM(b.grandTotal) FROM Bill b " +
           "WHERE b.store.id = :storeId AND b.status='PAID' AND b.createdAt BETWEEN :from AND :to " +
           "GROUP BY b.paymentMethod")
    List<Object[]> getPaymentMethodStats(@Param("storeId") Long storeId,
                                         @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
