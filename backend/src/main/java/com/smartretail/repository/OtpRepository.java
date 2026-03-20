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
public interface OtpRepository extends JpaRepository<OtpVerification, Long> {
    Optional<OtpVerification> findTopByIdentifierAndPurposeAndVerifiedFalseOrderByCreatedAtDesc(
        String identifier, OtpVerification.OtpPurpose purpose);
    void deleteByIdentifierAndPurpose(String identifier, OtpVerification.OtpPurpose purpose);
    void deleteByExpiresAtBefore(java.time.LocalDateTime dt);
}
