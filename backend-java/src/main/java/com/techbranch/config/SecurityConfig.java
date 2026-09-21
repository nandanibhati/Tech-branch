package com.techbranch.config;

import com.techbranch.security.JwtAuthFilter;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

  private final JwtAuthFilter jwtAuthFilter;

  public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
    this.jwtAuthFilter = jwtAuthFilter;
  }

  @Bean
  public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    http
        .csrf(csrf -> csrf.disable())
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .httpBasic(basic -> basic.disable())
        .formLogin(form -> form.disable())
        // JwtAuthFilter (mirrors requireAuth.js) handles authentication — is this a
        // valid, logged-in user. These rules add authorization on top (mirrors
        // requireRole.js): employees/purchase-orders/orders/settings/pending-approvals
        // are admin-only, matching the frontend's RequireAdmin-gated pages.
        .authorizeHttpRequests(auth -> auth
            // Master/system routes authenticate themselves (a shared-secret header checked
            // in MasterService, not a login) — see MasterService's class comment. Permit at
            // this layer; JwtAuthFilter also skips them since there's no user token involved.
            .requestMatchers("/api/master/**").permitAll()
            .requestMatchers("/api/system/**").permitAll()
            // Wholesaler accounts see only this narrow, field-restricted view (see
            // WholesaleController/WholesaleDeviceView) — explicitly locked out of every
            // other resource endpoint below, since those would otherwise fall through to
            // the final permitAll (any *authenticated* user, any role) and hand a
            // wholesaler login full device/financial data. Admins can additionally hit it to
            // preview exactly what the wholesaler-facing view looks like — same restricted
            // projection, no extra data exposed, since WholesaleDeviceView doesn't vary by role.
            .requestMatchers("/api/wholesale/**").hasAnyRole("WHOLESALER", "ADMIN")
            .requestMatchers("/api/auth/pending/**").hasRole("ADMIN")
            // Admin-provisioned accounts (wholesalers, or a staff account without the
            // public signup+approval round-trip) — same shape as signup's own role
            // bootstrap, just triggered by an admin instead of self-serve.
            .requestMatchers("/api/auth/accounts").hasRole("ADMIN")
            // Full account list + role changes are admin-only — this is real access-control
            // (who can log in as admin), not the Employees directory's free-text job-title
            // "Role" field, which any authenticated user can already read.
            .requestMatchers("/api/auth/users/**").hasRole("ADMIN")
            .requestMatchers("/api/purchase-orders/**").hasRole("ADMIN")
            // Any authenticated staff member can log a sale (auto-created when a device's
            // sale details are saved) — but only admins can read/edit/delete the Sales &
            // Orders ledger itself, since it exposes revenue/profit figures. The dedupe check
            // that sale-logging needs (has this SKU already been logged?) is carved out to its
            // own boolean-only endpoint so it doesn't require ledger read access — must be
            // declared before the general /api/orders/** admin-only rule below, same reasoning
            // as the settings/employees method-specific rules above.
            .requestMatchers(HttpMethod.POST, "/api/orders").permitAll()
            .requestMatchers(HttpMethod.GET, "/api/orders/exists").hasAnyRole("ADMIN", "EMPLOYEE")
            .requestMatchers("/api/orders/**").hasRole("ADMIN")
            // Reading settings/employees is needed broadly (repair grouping, manual entry
            // defaults, dashboard, task assignment) so every authenticated staff member can
            // GET; only admins can change them. These method-specific rules must be declared
            // before the general /api/employees|settings/** matcher below — Spring Security
            // takes the FIRST matching rule, so the broader EMPLOYEE-allowed rule would
            // otherwise shadow these admin-only checks for PUT/POST/DELETE.
            .requestMatchers(HttpMethod.PUT, "/api/settings/**").hasRole("ADMIN")
            .requestMatchers(HttpMethod.POST, "/api/employees/**").hasRole("ADMIN")
            .requestMatchers(HttpMethod.PUT, "/api/employees/**").hasRole("ADMIN")
            .requestMatchers(HttpMethod.DELETE, "/api/employees/**").hasRole("ADMIN")
            .requestMatchers(
                "/api/devices/**",
                "/api/parts/**",
                "/api/notes/**",
                "/api/tasks/**",
                "/api/employees/**",
                "/api/settings/**",
                "/api/templates/**",
                "/api/alerts/**")
                .hasAnyRole("ADMIN", "EMPLOYEE")
            .anyRequest().permitAll())
        .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

    return http.build();
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration configuration = new CorsConfiguration();
    configuration.setAllowedOriginPatterns(List.of("*"));
    configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    configuration.setAllowedHeaders(List.of("*"));

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", configuration);
    return source;
  }
}
