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
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByPhone(String phone);
    Optional<Customer> findByEmail(String email);
    List<Customer> findByStoreId(Long storeId);
    Page<Customer> findByStoreId(Long storeId, Pageable pageable);
    List<Customer> findByStoreIdAndTier(Long storeId, Customer.CustomerTier tier);

    @Query("SELECT c FROM Customer c WHERE c.store.id = :storeId AND " +
           "(LOWER(c.name) LIKE LOWER(CONCAT('%',:q,'%')) OR c.phone LIKE CONCAT('%',:q,'%'))")
    List<Customer> search(@Param("storeId") Long storeId, @Param("q") String q);

    @Query("SELECT COUNT(c) FROM Customer c WHERE c.store.id = :storeId AND c.tier = :tier")
    long countByStoreAndTier(@Param("storeId") Long storeId, @Param("tier") Customer.CustomerTier tier);
}
