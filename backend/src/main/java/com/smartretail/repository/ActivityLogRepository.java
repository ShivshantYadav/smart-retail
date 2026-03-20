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
public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findByStoreIdOrderByCreatedAtDesc(Long storeId);
    Page<ActivityLog> findByStoreIdOrderByCreatedAtDesc(Long storeId, Pageable pageable);
}
