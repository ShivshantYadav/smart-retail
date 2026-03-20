package com.smartretail.service;

import com.smartretail.model.*;
import com.smartretail.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class WhatsAppService {

    @Value("${app.whatsapp.api-url}")
    private String apiUrl;

    @Value("${app.whatsapp.token}")
    private String token;

    @Value("${app.whatsapp.phone-id}")
    private String phoneId;

    @Value("${app.whatsapp.enabled:false}")
    private boolean enabled;

    public boolean sendBillMessage(String phone, String storeName, String invoiceNumber, BigDecimal total) {
        if (!enabled) {
            log.info("[WhatsApp MOCK] Bill sent to +91{} — Invoice: {} Total: ₹{}", phone, invoiceNumber, total);
            return true;
        }
        try {
            RestTemplate rest = new RestTemplate();
            String url = apiUrl + "/" + phoneId + "/messages";
            String body = """
                {
                  "messaging_product": "whatsapp",
                  "to": "91%s",
                  "type": "text",
                  "text": {
                    "body": "🧾 *%s*\\n\\nInvoice: %s\\nTotal: ₹%.2f\\n\\nThank you for shopping with us! 🛒\\n\\n_SmartRetail POS_"
                  }
                }
                """.formatted(phone, storeName, invoiceNumber, total);

            var headers = new org.springframework.http.HttpHeaders();
            headers.setBearerAuth(token);
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
            var request = new org.springframework.http.HttpEntity<>(body, headers);
            rest.postForEntity(url, request, String.class);
            return true;
        } catch (Exception e) {
            log.error("WhatsApp send failed: {}", e.getMessage());
            return false;
        }
    }

    public boolean sendOtpWhatsApp(String phone, String otp) {
        if (!enabled) {
            log.info("[WhatsApp MOCK] OTP {} sent to {}", otp, phone);
            return true;
        }
        // Similar API call...
        return true;
    }
}
