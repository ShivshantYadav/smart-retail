package com.smartretail.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import jakarta.mail.internet.MimeMessage;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:noreply@smartretail.in}")
    private String fromEmail;

    @Value("${app.mail.from-name:SmartRetail POS}")
    private String fromName;

    public void sendOtpEmail(String to, String otp, String purpose) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject("SmartRetail POS - OTP Verification");
            helper.setText(buildOtpHtml(otp, purpose), true);
            mailSender.send(msg);
            log.info("OTP email sent to {}", to);
        } catch (Exception e) {
            log.error("Failed to send OTP email to {}: {}", to, e.getMessage());
            // Don't throw — log and continue so login still works
        }
    }

    public void sendBillEmail(String to, String customerName, String invoiceNumber,
                              String storeName, String total, String itemsHtml) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject("Your Bill from " + storeName + " - " + invoiceNumber);
            helper.setText(buildBillHtml(customerName, invoiceNumber, storeName, total, itemsHtml), true);
            mailSender.send(msg);
        } catch (Exception e) {
            log.error("Failed to send bill email: {}", e.getMessage());
        }
    }

    public void sendWelcomeEmail(String to, String name, String username,
                                 String password, String storeName, String role) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject("Welcome to SmartRetail POS - Your Account Details");
            helper.setText(buildWelcomeHtml(name, username, password, storeName, role), true);
            mailSender.send(msg);
        } catch (Exception e) {
            log.error("Failed to send welcome email to {}: {}", to, e.getMessage());
        }
    }

    private String buildOtpHtml(String otp, String purpose) {
        return "<div style='font-family:Arial,sans-serif;max-width:500px;margin:0 auto;'>"
            + "<div style='background:#1a237e;padding:20px;text-align:center;'>"
            + "<h1 style='color:white;margin:0;'>SmartRetail POS</h1></div>"
            + "<div style='padding:30px;background:#f5f5f5;'>"
            + "<h2 style='color:#333;'>OTP Verification</h2>"
            + "<p style='color:#666;'>Your OTP for <b>" + purpose + "</b> is:</p>"
            + "<div style='background:#fff;border:2px solid #1a237e;border-radius:8px;"
            + "padding:20px;text-align:center;'>"
            + "<h1 style='color:#1a237e;font-size:40px;letter-spacing:10px;margin:0;'>"
            + otp + "</h1></div>"
            + "<p style='color:#999;font-size:12px;margin-top:20px;'>"
            + "This OTP expires in 10 minutes. Do not share with anyone.</p>"
            + "</div></div>";
    }

    private String buildBillHtml(String customerName, String invoiceNumber,
                                  String storeName, String total, String itemsHtml) {
        return "<div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;'>"
            + "<div style='background:#1a237e;padding:20px;text-align:center;'>"
            + "<h1 style='color:white;margin:0;'>" + storeName + "</h1>"
            + "<p style='color:#90caf9;margin:5px 0;'>Tax Invoice</p></div>"
            + "<div style='padding:20px;'>"
            + "<p>Dear <b>" + customerName + "</b>,</p>"
            + "<p>Thank you for shopping! Invoice: <b>" + invoiceNumber + "</b></p>"
            + "<table style='width:100%;border-collapse:collapse;'>" + itemsHtml + "</table>"
            + "<div style='text-align:right;margin-top:20px;'>"
            + "<h2 style='color:#1a237e;'>Total: &#8377;" + total + "</h2></div>"
            + "</div></div>";
    }

    private String buildWelcomeHtml(String name, String username,
                                     String password, String storeName, String role) {
        return "<div style='font-family:Arial,sans-serif;max-width:500px;margin:0 auto;'>"
            + "<div style='background:#1a237e;padding:20px;text-align:center;'>"
            + "<h1 style='color:white;margin:0;'>SmartRetail POS</h1></div>"
            + "<div style='padding:30px;background:#f5f5f5;'>"
            + "<h2>Welcome, " + name + "!</h2>"
            + "<p>Your account has been created for <b>" + storeName
            + "</b> as <b>" + role + "</b>.</p>"
            + "<div style='background:#fff;border-left:4px solid #1a237e;padding:15px;margin:20px 0;'>"
            + "<p><b>Username:</b> " + username + "</p>"
            + "<p><b>Password:</b> " + password + "</p>"
            + "<p><b>Login URL:</b> http://localhost:3000</p></div>"
            + "<p style='color:#f44336;font-size:12px;'>Please change your password after first login.</p>"
            + "</div></div>";
    }
}
