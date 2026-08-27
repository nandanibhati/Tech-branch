package com.techbranch.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Sends transactional email via Resend's REST API — no SDK dependency, just one POST. Used for
 * the password-reset flow only, for now.
 */
@Service
public class EmailService {

  private static final Logger log = LoggerFactory.getLogger(EmailService.class);
  private static final URI RESEND_URL = URI.create("https://api.resend.com/emails");

  private final String apiKey;
  private final String fromAddress;
  private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  private final ObjectMapper json = new ObjectMapper();

  public EmailService(
      @Value("${app.email.resend-api-key:}") String apiKey,
      @Value("${app.email.from}") String fromAddress) {
    this.apiKey = apiKey;
    this.fromAddress = fromAddress;
  }

  public void sendPasswordReset(String toEmail, String resetUrl) {
    if (apiKey.isBlank()) {
      // Logged, not thrown — a misconfigured deployment shouldn't make forgot-password
      // reveal whether an email is registered by behaving differently on send failure.
      log.error("RESEND_API_KEY is not set — password reset email to {} was not sent.", toEmail);
      return;
    }
    String html =
        "<p>Someone requested a password reset for your Tech Branch account.</p>"
            + "<p><a href=\""
            + resetUrl
            + "\">Click here to set a new password</a> — this link expires in 30 minutes.</p>"
            + "<p>If you didn't request this, you can safely ignore this email.</p>";
    try {
      String body =
          json.writeValueAsString(
              Map.of(
                  "from", fromAddress,
                  "to", List.of(toEmail),
                  "subject", "Reset your Tech Branch password",
                  "html", html));
      HttpRequest request =
          HttpRequest.newBuilder()
              .uri(RESEND_URL)
              .header("Authorization", "Bearer " + apiKey)
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString(body))
              .build();
      HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
      if (response.statusCode() >= 300) {
        log.error("Resend API returned {} sending to {}: {}", response.statusCode(), toEmail, response.body());
      }
    } catch (Exception e) {
      log.error("Failed to send password reset email to {}", toEmail, e);
    }
  }
}
