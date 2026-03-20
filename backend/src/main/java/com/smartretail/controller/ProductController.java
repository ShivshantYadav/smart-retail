package com.smartretail.controller;

import com.smartretail.model.*;
import com.smartretail.repository.*;
import com.smartretail.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
@Slf4j
public class ProductController {

    private final ProductRepository productRepo;
    private final StoreRepository storeRepo;
    private final SupplierRepository supplierRepo;
    private final UserRepository userRepo;
    private final ProductService productService;
    private final QRCodeService qrCodeService;

    @GetMapping("/store/{storeId}")
    public ResponseEntity<?> getProducts(@PathVariable Long storeId,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "50") int size,
                                          @RequestParam(required = false) String q) {
        try {
            if (q != null && !q.isBlank()) {
                return ResponseEntity.ok(productRepo.search(storeId, q));
            }
            return ResponseEntity.ok(productRepo.findByStoreId(storeId, PageRequest.of(page, size)));
        } catch (Exception e) {
            log.error("Get products error: {}", e.getMessage());
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/scan/{code}")
    public ResponseEntity<?> scanProduct(@PathVariable String code,
                                          @RequestParam Long storeId) {
        try {
            Product p = productService.findByBarcodeOrSku(code);
            if (p == null || !p.getStore().getId().equals(storeId)) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(p);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProduct(@PathVariable Long id) {
        return productRepo.findById(id).map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','STORE_ADMIN','MANAGER','INVENTORY_MANAGER')")
    public ResponseEntity<?> createProduct(@RequestBody Map<String, Object> req,
                                            @AuthenticationPrincipal UserDetails ud) {
        try {
            User createdBy = userRepo.findByUsername(ud.getUsername()).orElse(null);

            Long storeId = Long.parseLong(req.get("storeId").toString());
            Store store = storeRepo.findById(storeId)
                    .orElseThrow(() -> new RuntimeException("Store not found: " + storeId));

            // Build product safely
            Product product = new Product();
            product.setName(req.get("name").toString());
            product.setBrand(getStr(req, "brand", ""));
            product.setCategory(getStr(req, "category", "General"));
            product.setSku(getStr(req, "sku", ""));
            product.setBarcode(getStr(req, "barcode", ""));
            product.setDescription(getStr(req, "description", ""));
            product.setUnit(getStr(req, "unit", "PCS"));
            product.setSellingPrice(new BigDecimal(req.get("sellingPrice").toString()));
            product.setPurchasePrice(new BigDecimal(getStr(req, "purchasePrice", "0")));
            product.setMrp(new BigDecimal(getStr(req, "mrp", req.get("sellingPrice").toString())));
            product.setGstPercentage(new BigDecimal(getStr(req, "gstPercentage", "18")));
            product.setHsnCode(getStr(req, "hsnCode", ""));
            product.setStockQuantity(Integer.parseInt(getStr(req, "stockQuantity", "0")));
            product.setReorderLevel(Integer.parseInt(getStr(req, "reorderLevel", "20")));
            product.setReorderQuantity(Integer.parseInt(getStr(req, "reorderQuantity", "50")));
            product.setDiscountPercentage(new BigDecimal(getStr(req, "discountPercentage", "0")));
            product.setStatus(Product.ProductStatus.ACTIVE);
            product.setStore(store);

            // Supplier (optional)
            if (req.get("supplierId") != null && !req.get("supplierId").toString().isBlank()) {
                try {
                    Long supplierId = Long.parseLong(req.get("supplierId").toString());
                    supplierRepo.findById(supplierId).ifPresent(product::setSupplier);
                } catch (Exception ignored) {}
            }

            // Save product (generates SKU, barcode, QR)
            Product saved = productService.saveProduct(product, createdBy);
            return ResponseEntity.ok(saved);

        } catch (Exception e) {
            log.error("Create product error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','STORE_ADMIN','MANAGER','INVENTORY_MANAGER')")
    public ResponseEntity<?> updateProduct(@PathVariable Long id,
                                            @RequestBody Map<String, Object> req) {
        try {
            Product p = productRepo.findById(id)
                    .orElseThrow(() -> new RuntimeException("Product not found"));

            if (req.get("name") != null) p.setName(req.get("name").toString());
            if (req.get("brand") != null) p.setBrand(req.get("brand").toString());
            if (req.get("category") != null) p.setCategory(req.get("category").toString());
            if (req.get("sellingPrice") != null) p.setSellingPrice(new BigDecimal(req.get("sellingPrice").toString()));
            if (req.get("mrp") != null) p.setMrp(new BigDecimal(req.get("mrp").toString()));
            if (req.get("purchasePrice") != null) p.setPurchasePrice(new BigDecimal(req.get("purchasePrice").toString()));
            if (req.get("stockQuantity") != null) p.setStockQuantity(Integer.parseInt(req.get("stockQuantity").toString()));
            if (req.get("discountPercentage") != null) p.setDiscountPercentage(new BigDecimal(req.get("discountPercentage").toString()));
            if (req.get("gstPercentage") != null) p.setGstPercentage(new BigDecimal(req.get("gstPercentage").toString()));
            if (req.get("hsnCode") != null) p.setHsnCode(req.get("hsnCode").toString());
            if (req.get("reorderLevel") != null) p.setReorderLevel(Integer.parseInt(req.get("reorderLevel").toString()));
            if (req.get("status") != null) p.setStatus(Product.ProductStatus.valueOf(req.get("status").toString()));

            // Regenerate QR after update
            try {
                p.setQrCodeImage(qrCodeService.generateProductQRBase64(p));
                p.setQrCodeData(qrCodeService.buildQRPayload(p));
            } catch (Exception qrEx) {
                log.warn("QR regeneration failed (non-critical): {}", qrEx.getMessage());
            }

            return ResponseEntity.ok(productRepo.save(p));
        } catch (Exception e) {
            log.error("Update product error: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/regenerate-qr")
    public ResponseEntity<?> regenerateQR(@PathVariable Long id) {
        try {
            productService.regenerateQR(id);
            return ResponseEntity.ok(Map.of("message", "QR regenerated successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/store/{storeId}/low-stock")
    public ResponseEntity<?> lowStock(@PathVariable Long storeId) {
        try {
            return ResponseEntity.ok(productRepo.findByStoreIdAndStockQuantityLessThanEqual(storeId, 20));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/store/{storeId}/expiring")
    public ResponseEntity<?> expiring(@PathVariable Long storeId,
                                       @RequestParam(defaultValue = "30") int days) {
        try {
            java.time.LocalDate cutoff = java.time.LocalDate.now().plusDays(days);
            return ResponseEntity.ok(productRepo.findExpiringProducts(storeId, cutoff));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private String getStr(Map<String, Object> req, String key, String defaultVal) {
        Object val = req.get(key);
        if (val == null || val.toString().isBlank()) return defaultVal;
        return val.toString();
    }
}
