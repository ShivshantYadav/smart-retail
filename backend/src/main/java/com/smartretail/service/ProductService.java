package com.smartretail.service;

import com.smartretail.model.*;
import com.smartretail.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {

    private final ProductRepository productRepo;
    private final InventoryTransactionRepository invTxnRepo;
    private final QRCodeService qrService;

    @Transactional
    public Product saveProduct(Product product, User createdBy) {
        // Auto-generate SKU if missing
        if (product.getSku() == null || product.getSku().isBlank()) {
            product.setSku(generateSku(product));
        }
        // Auto-generate barcode if missing
        if (product.getBarcode() == null || product.getBarcode().isBlank()) {
            product.setBarcode(generateBarcode());
        }

        // Save first to get ID
        Product saved = productRepo.save(product);

        // Generate QR code — non-critical
        try {
            String qrBase64 = qrService.generateProductQRBase64(saved);
            saved.setQrCodeData(qrService.buildQRPayload(saved));
            saved.setQrCodeImage(qrBase64);
            saved = productRepo.save(saved);
            log.info("QR generated for product id={}", saved.getId());
        } catch (Exception e) {
            log.warn("QR generation skipped for product {}: {}", saved.getId(), e.getMessage());
        }

        // Record initial inventory transaction
        if (product.getStockQuantity() != null && product.getStockQuantity() > 0) {
            try {
                InventoryTransaction txn = new InventoryTransaction();
                txn.setProduct(saved);
                txn.setStore(saved.getStore());
                txn.setType(InventoryTransaction.TxnType.IN);
                txn.setQuantity(product.getStockQuantity());
                txn.setBeforeQty(0);
                txn.setAfterQty(product.getStockQuantity());
                txn.setReferenceType("MANUAL");
                txn.setNotes("Initial stock entry");
                txn.setCreatedBy(createdBy);
                invTxnRepo.save(txn);
            } catch (Exception e) {
                log.warn("Inventory transaction failed (non-critical): {}", e.getMessage());
            }
        }

        return saved;
    }

    public Product findByBarcodeOrSku(String code) {
        return productRepo.findByBarcode(code)
                .orElseGet(() -> productRepo.findBySku(code).orElse(null));
    }

    @Transactional
    public void regenerateQR(Long productId) {
        Product p = productRepo.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found: " + productId));
        try {
            p.setQrCodeImage(qrService.generateProductQRBase64(p));
            p.setQrCodeData(qrService.buildQRPayload(p));
            productRepo.save(p);
        } catch (Exception e) {
            throw new RuntimeException("QR generation failed: " + e.getMessage());
        }
    }

    private String generateSku(Product p) {
        String brand = p.getBrand() != null && !p.getBrand().isBlank()
                ? p.getBrand().substring(0, Math.min(3, p.getBrand().length())).toUpperCase()
                : "PRD";
        String cat = p.getCategory() != null && !p.getCategory().isBlank()
                ? p.getCategory().substring(0, Math.min(3, p.getCategory().length())).toUpperCase()
                : "GEN";
        return brand + "-" + cat + "-" + (System.currentTimeMillis() % 100000);
    }

    private String generateBarcode() {
        return String.format("890%010d", System.currentTimeMillis() % 10000000000L);
    }
}
