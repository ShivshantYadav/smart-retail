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
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    List<User> findByStoreId(Long storeId);
    List<User> findByStoreIdAndRole(Long storeId, User.UserRole role);
    List<User> findByStoreIdAndActive(Long storeId, boolean active);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
}
