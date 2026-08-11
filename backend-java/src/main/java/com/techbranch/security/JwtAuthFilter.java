package com.techbranch.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Gates every route except /health, /api/auth/signup, and /api/auth/login, mirroring
 * routes/auth.js's authRouter.get("/me", requireAuth, me) — signup/login are public but
 * /me itself still requires a token, same as everything outside /api/auth. Writes the
 * same {"error": "..."} bodies requireAuth.js does, rather than Spring Security's default
 * 401 shape, so the frontend's error handling (which reads body.error) needs no changes.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

  private final JwtService jwtService;

  public JwtAuthFilter(JwtService jwtService) {
    this.jwtService = jwtService;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    String path = request.getRequestURI();
    return path.equals("/api/auth/signup")
        || path.equals("/api/auth/login")
        || path.equals("/health")
        || "OPTIONS".equalsIgnoreCase(request.getMethod());
  }

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    String header = request.getHeader("Authorization");
    String token = header != null && header.startsWith("Bearer ") ? header.substring(7) : null;

    if (token == null) {
      writeUnauthorized(response, "Not authenticated");
      return;
    }

    try {
      Claims claims = jwtService.verify(token);
      String userId = claims.get("sub", String.class);
      String role = claims.get("role", String.class);
      List<SimpleGrantedAuthority> authorities = role != null
          ? List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
          : List.of();
      var authentication = new UsernamePasswordAuthenticationToken(userId, null, authorities);
      SecurityContextHolder.getContext().setAuthentication(authentication);
      chain.doFilter(request, response);
    } catch (JwtException e) {
      writeUnauthorized(response, "Invalid or expired session");
    }
  }

  private void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
    response.setContentType("application/json");
    response.getWriter().write("{\"error\":\"" + message + "\"}");
  }
}
