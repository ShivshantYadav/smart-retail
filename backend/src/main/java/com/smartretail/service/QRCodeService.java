package com.smartretail.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.smartretail.model.Product;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
public class QRCodeService {

    public String generateProductQRBase64(Product product) throws WriterException, IOException {
        // Build QR payload with full product info
        String qrData = buildQRPayload(product);

        QRCodeWriter writer = new QRCodeWriter();
        Map<EncodeHintType, Object> hints = new HashMap<>();
        hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H);
        hints.put(EncodeHintType.MARGIN, 2);
        hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");

        int size = 300;
        BitMatrix matrix = writer.encode(qrData, BarcodeFormat.QR_CODE, size, size, hints);
        BufferedImage qrImage = MatrixToImageWriter.toBufferedImage(matrix);

        // Add label below QR
        BufferedImage labeled = addLabelToQR(qrImage, product.getName(), product.getBarcode(), product.getSellingPrice().toString());

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(labeled, "PNG", baos);
        return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
    }

    public String buildQRPayload(Product product) {
        // JSON-style QR payload for scanning at POS
        return String.format("{\"id\":%d,\"sku\":\"%s\",\"barcode\":\"%s\",\"name\":\"%s\",\"price\":%.2f,\"gst\":%.2f}",
            product.getId(),
            product.getSku() != null ? product.getSku() : "",
            product.getBarcode() != null ? product.getBarcode() : "",
            product.getName().replace("\"", "'"),
            product.getSellingPrice(),
            product.getGstPercentage());
    }

    private BufferedImage addLabelToQR(BufferedImage qrImage, String name, String barcode, String price) {
        int labelHeight = 60;
        int totalHeight = qrImage.getHeight() + labelHeight;
        int width = qrImage.getWidth();

        BufferedImage combined = new BufferedImage(width, totalHeight, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = combined.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);

        // White background
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, width, totalHeight);

        // Draw QR
        g.drawImage(qrImage, 0, 0, null);

        // Label area
        g.setColor(new Color(26, 35, 126)); // dark blue
        g.fillRect(0, qrImage.getHeight(), width, labelHeight);

        g.setColor(Color.WHITE);
        g.setFont(new Font("Arial", Font.BOLD, 11));
        FontMetrics fm = g.getFontMetrics();
        String displayName = name.length() > 28 ? name.substring(0, 25) + "..." : name;
        g.drawString(displayName, (width - fm.stringWidth(displayName)) / 2, qrImage.getHeight() + 18);

        g.setFont(new Font("Arial", Font.PLAIN, 10));
        fm = g.getFontMetrics();
        String barcodeStr = barcode != null ? "SKU: " + barcode : "";
        g.drawString(barcodeStr, (width - fm.stringWidth(barcodeStr)) / 2, qrImage.getHeight() + 34);

        g.setFont(new Font("Arial", Font.BOLD, 13));
        fm = g.getFontMetrics();
        String priceStr = "₹" + price;
        g.setColor(new Color(255, 213, 79)); // yellow
        g.drawString(priceStr, (width - fm.stringWidth(priceStr)) / 2, qrImage.getHeight() + 54);

        g.dispose();
        return combined;
    }

    public String generateBillQRBase64(String invoiceNumber, String storeCode, double total) throws WriterException, IOException {
        String qrData = String.format("BILL:%s|STORE:%s|TOTAL:%.2f", invoiceNumber, storeCode, total);

        QRCodeWriter writer = new QRCodeWriter();
        Map<EncodeHintType, Object> hints = new HashMap<>();
        hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
        hints.put(EncodeHintType.MARGIN, 1);

        BitMatrix matrix = writer.encode(qrData, BarcodeFormat.QR_CODE, 150, 150, hints);
        BufferedImage qrImage = MatrixToImageWriter.toBufferedImage(matrix);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(qrImage, "PNG", baos);
        return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
    }
}
