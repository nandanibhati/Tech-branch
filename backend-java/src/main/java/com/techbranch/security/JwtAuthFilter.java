package com.techbranch.security;

import com.techbranch.entity.User;
import com.techbranch.repository.UserRepository;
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
 * Gates every route except /health, /api/auth/signup, /api/auth/login,
 * /api/auth/forgot-password, and /api/auth/reset-password — those are usable by a signed-out
 * visitor by design (forgot/reset especially: the whole point is recovering access without a
 * valid session). Everything else, including /me, requires a token. Writes the same
 * {"error": "..."} bodies the old Node backend did, rather than Spring Security's default 401
 * shape, so the frontend's error handling (which reads body.error) needs no changes.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

  private final JwtService jwtService;
  private final UserRepository userRepository;

  public JwtAuthFilter(JwtService jwtService, UserRepository userRepository) {
    this.jwtService = jwtService;
    this.userRepository = userRepository;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    String path = request.getRequestURI();
    return path.equals("/api/auth/signup")
        || path.equals("/api/auth/login")
        || path.equals("/api/auth/forgot-password")
        || path.equals("/api/auth/reset-password")
        || path.equals("/health")
        || path.startsWith("/api/master/")
        || path.startsWith("/api/system/")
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
      // The token's own "role" claim is a snapshot from login time — an admin revoking or
      // demoting a user (AuthService#updateRole) or deactivating their account only ever
      // touches the users table, so trusting the claim let a role change or termination sit
      // unenforced for up to app.jwt.ttl-days (7 days) until the old token happened to expire.
      // Re-reading the live user on every request costs a lookup but closes that window
      // immediately: a deleted/not-found user or one whose status isn't "active" is rejected
      // outright, and authorities are built from the CURRENT role, not the token's.
      User user = userRepository.findById(userId).orElse(null);
      if (user == null || !"active".equals(user.getStatus())) {
        writeUnauthorized(response, "Invalid or expired session");
        return;
      }
      String role = user.getRole();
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
