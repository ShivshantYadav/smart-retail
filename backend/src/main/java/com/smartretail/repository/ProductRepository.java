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
public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findByBarcode(String barcode);
    Optional<Product> findBySku(String sku);
    List<Product> findByStoreId(Long storeId);
    Page<Product> findByStoreId(Long storeId, Pageable pageable);
    List<Product> findByStoreIdAndStatus(Long storeId, Product.ProductStatus status);
    List<Product> findByStoreIdAndStockQuantityLessThanEqual(Long storeId, Integer threshold);

    @Query("SELECT p FROM Product p WHERE p.store.id = :storeId AND " +
           "p.expiryDate IS NOT NULL AND p.expiryDate <= :cutoff AND p.status = 'ACTIVE'")
    List<Product> findExpiringProducts(@Param("storeId") Long storeId,
                                       @Param("cutoff") java.time.LocalDate cutoff);

    @Query("SELECT p FROM Product p WHERE p.store.id = :storeId AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " LOWER(p.brand) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " p.barcode LIKE CONCAT('%',:q,'%'))")
    List<Product> search(@Param("storeId") Long storeId, @Param("q") String q);
}
