package com.techbranch.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtService {

  private static final Logger log = LoggerFactory.getLogger(JwtService.class);

  // The placeholder from application.yml/.env.example — anyone can read it off GitHub,
  // so a deployment that forgets to set JWT_SECRET is signing tokens with a public key
  // and letting anyone forge an admin session. We still start (local/dev relies on the
  // default working out of the box) but make it impossible to miss in the server logs.
  private static final String PLACEHOLDER_SECRET = "replace-with-a-long-random-string";

  private final SecretKey key;
  private final Duration ttl;

  public JwtService(
      @Value("${app.jwt.secret}") String secret,
      @Value("${app.jwt.ttl-days}") long ttlDays) {
    if (PLACEHOLDER_SECRET.equals(secret)) {
      log.warn(
          "app.jwt.secret is still the default placeholder value — anyone can forge admin "
              + "tokens with it. Set JWT_SECRET to a long random string before exposing this "
              + "server outside local development.");
    }
    this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    this.ttl = Duration.ofDays(ttlDays);
  }

  public String issue(String userId, String role) {
    Instant now = Instant.now();
    return Jwts.builder()
        .claim("sub", userId)
        .claim("role", role)
        .issuedAt(Date.from(now))
        .expiration(Date.from(now.plus(ttl)))
        .signWith(key)
        .compact();
  }

  /** @throws JwtException if the token is missing, malformed, expired, or has a bad signature. */
  public Claims verify(String token) throws JwtException {
    return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
  }

  // Short-lived, single-purpose — same signing key as session tokens (no extra secret to
  // manage) but a "purpose" claim so a leaked/expired reset link can never be replayed as a
  // login session, and a real session token can't be used to reset a password either.
  private static final Duration RESET_TTL = Duration.ofMinutes(30);

  public String issueResetToken(String userId) {
    Instant now = Instant.now();
    return Jwts.builder()
        .claim("sub", userId)
        .claim("purpose", "reset")
        .issuedAt(Date.from(now))
        .expiration(Date.from(now.plus(RESET_TTL)))
        .signWith(key)
        .compact();
  }

  /** @throws JwtException if the token is missing, malformed, expired, has a bad signature, or isn't a reset token. */
  public String verifyResetToken(String token) throws JwtException {
    Claims claims = verify(token);
    if (!"reset".equals(claims.get("purpose", String.class))) {
      throw new JwtException("Not a password reset token");
    }
    return claims.get("sub", String.class);
  }
}
