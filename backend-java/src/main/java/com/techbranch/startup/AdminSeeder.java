package com.techbranch.startup;

import com.techbranch.entity.User;
import com.techbranch.repository.UserRepository;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Lets an operator pin the admin account via environment variables instead of
 * relying on "the first person to sign up becomes admin" — set once and every
 * boot syncs the account to match, so rotating the password just means updating
 * the env var and restarting. Direct port of backend/src/startup/seedAdmin.js.
 */
@Component
public class AdminSeeder implements ApplicationRunner {

  private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final String email;
  private final String password;
  private final String name;

  public AdminSeeder(
      UserRepository userRepository,
      PasswordEncoder passwordEncoder,
      @Value("${app.admin.email}") String email,
      @Value("${app.admin.password}") String password,
      @Value("${app.admin.name}") String name) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.email = email;
    this.password = password;
    this.name = name;
  }

  @Override
  public void run(ApplicationArguments args) {
    if (email == null || email.isBlank() || password == null || password.isBlank()) {
      return;
    }
    String normalizedEmail = email.trim().toLowerCase();
    String passwordHash = passwordEncoder.encode(password);

    User existing = userRepository.findByEmail(normalizedEmail).orElse(null);
    if (existing != null) {
      existing.setPasswordHash(passwordHash);
      existing.setRole("admin");
      existing.setStatus("active");
      userRepository.save(existing);
      log.info("Synced admin account from env: {}", normalizedEmail);
    } else {
      User admin = new User();
      admin.setId(UUID.randomUUID().toString());
      admin.setFullName(name == null || name.isBlank() ? "Admin" : name.trim());
      admin.setEmail(normalizedEmail);
      admin.setPasswordHash(passwordHash);
      admin.setRole("admin");
      admin.setStatus("active");
      userRepository.save(admin);
      log.info("Created admin account from env: {}", normalizedEmail);
    }
  }
}
