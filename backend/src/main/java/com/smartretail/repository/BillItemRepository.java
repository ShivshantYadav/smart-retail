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
public interface BillItemRepository extends JpaRepository<BillItem, Long> {
    List<BillItem> findByBillId(Long billId);

    @Query("SELECT bi.product.id, bi.product.name, SUM(bi.quantity), SUM(bi.totalAmount) " +
           "FROM BillItem bi JOIN bi.bill b WHERE b.store.id = :storeId " +
           "AND b.status = 'PAID' AND b.createdAt BETWEEN :from AND :to " +
           "GROUP BY bi.product.id, bi.product.name ORDER BY SUM(bi.totalAmount) DESC")
    List<Object[]> getTopProducts(@Param("storeId") Long storeId,
                                  @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
