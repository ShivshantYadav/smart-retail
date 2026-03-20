package com.smartretail.controller;

import com.smartretail.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/analytics")
@RequiredArgsConstructor
@Slf4j
public class AnalyticsController {

    private final BillRepository billRepo;
    private final BillItemRepository billItemRepo;
    private final CustomerRepository customerRepo;
    private final ProductRepository productRepo;

    @GetMapping("/store/{storeId}/summary")
    public ResponseEntity<?> summary(@PathVariable Long storeId,
                                      @RequestParam(defaultValue = "30") int days) {
        try {
            LocalDateTime from = LocalDateTime.now().minusDays(days);
            LocalDateTime to   = LocalDateTime.now();

            List<com.smartretail.model.Bill> bills = billRepo.findByStoreAndDateRange(storeId, from, to);

            BigDecimal totalRevenue = bills.stream()
                    .filter(b -> b.getStatus() == com.smartretail.model.Bill.BillStatus.PAID)
                    .map(b -> b.getGrandTotal() != null ? b.getGrandTotal() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            long totalBills = bills.stream()
                    .filter(b -> b.getStatus() == com.smartretail.model.Bill.BillStatus.PAID)
                    .count();

            BigDecimal avgBillValue = totalBills > 0
                    ? totalRevenue.divide(BigDecimal.valueOf(totalBills), 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            List<Object[]> topProducts = new ArrayList<>();
            List<Object[]> paymentStats = new ArrayList<>();
            try { topProducts  = billItemRepo.getTopProducts(storeId, from, to); } catch (Exception e) { log.warn("topProducts query failed: {}", e.getMessage()); }
            try { paymentStats = billRepo.getPaymentMethodStats(storeId, from, to); } catch (Exception e) { log.warn("paymentStats query failed: {}", e.getMessage()); }

            Map<String, Object> result = new HashMap<>();
            result.put("totalRevenue",   totalRevenue);
            result.put("totalBills",     totalBills);
            result.put("avgBillValue",   avgBillValue);
            result.put("topProducts",    topProducts);
            result.put("paymentMethods", paymentStats);
            result.put("todayRevenue",   safeGet(() -> billRepo.getTodayRevenue(storeId)));
            result.put("monthlyRevenue", safeGet(() -> billRepo.getMonthlyRevenue(storeId)));

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Summary error: {}", e.getMessage(), e);
            return ResponseEntity.ok(Map.of(
                "totalRevenue", 0, "totalBills", 0, "avgBillValue", 0,
                "topProducts", List.of(), "paymentMethods", List.of(),
                "todayRevenue", 0, "monthlyRevenue", 0
            ));
        }
    }

    @GetMapping("/store/{storeId}/sales-trend")
    public ResponseEntity<?> salesTrend(@PathVariable Long storeId,
                                         @RequestParam(defaultValue = "14") int days) {
        try {
            List<Map<String, Object>> trend = new ArrayList<>();
            for (int i = days - 1; i >= 0; i--) {
                LocalDateTime dayStart = LocalDateTime.now().minusDays(i).toLocalDate().atStartOfDay();
                LocalDateTime dayEnd   = dayStart.plusDays(1);
                List<com.smartretail.model.Bill> dayBills = billRepo.findByStoreAndDateRange(storeId, dayStart, dayEnd);
                BigDecimal dayRevenue = dayBills.stream()
                        .filter(b -> b.getStatus() == com.smartretail.model.Bill.BillStatus.PAID)
                        .map(b -> b.getGrandTotal() != null ? b.getGrandTotal() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                long billCount = dayBills.stream()
                        .filter(b -> b.getStatus() == com.smartretail.model.Bill.BillStatus.PAID)
                        .count();
                Map<String, Object> day = new HashMap<>();
                day.put("date",    dayStart.toLocalDate().toString());
                day.put("revenue", dayRevenue);
                day.put("bills",   billCount);
                trend.add(day);
            }
            return ResponseEntity.ok(trend);
        } catch (Exception e) {
            log.error("Sales trend error: {}", e.getMessage(), e);
            return ResponseEntity.ok(List.of());
        }
    }

    private BigDecimal safeGet(java.util.function.Supplier<BigDecimal> fn) {
        try { return fn.get(); } catch (Exception e) { return BigDecimal.ZERO; }
    }
}
