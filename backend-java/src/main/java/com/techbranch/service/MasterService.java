package com.techbranch.service;

import com.techbranch.entity.SystemFlag;
import com.techbranch.entity.User;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.exception.UnauthorizedException;
import com.techbranch.repository.SystemFlagRepository;
import com.techbranch.repository.UserRepository;
import com.techbranch.security.JwtService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Backs the hidden master-key page — recovery access independent of the normal admin/employee
 * role system entirely, so it still works even if every real account is locked out, deleted, or
 * demoted by mistake. Gated by a single shared secret (MASTER_KEY) checked per-request rather
 * than a login/session, and not tied to any user account, on purpose: there's nothing in this
 * system for that secret to be "revoked" out of short of changing the env var and redeploying.
 */
@Service
public class MasterService {

  private final UserRepository userRepository;
  private final SystemFlagRepository systemFlagRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
  private final String masterKey;

  public MasterService(
      UserRepository userRepository,
      SystemFlagRepository systemFlagRepository,
      PasswordEncoder passwordEncoder,
      JwtService jwtService,
      @Value("${app.master-key:}") String masterKey) {
    this.userRepository = userRepository;
    this.systemFlagRepository = systemFlagRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.masterKey = masterKey;
  }

  // MessageDigest.isEqual is constant-time for equal-length inputs — an attacker measuring
  // response time can't narrow down the key one byte at a time the way a plain String.equals
  // (which short-circuits on the first mismatch) would let them.
  public void checkKey(String provided) {
    if (masterKey.isEmpty()
        || provided == null
        || !MessageDigest.isEqual(
            masterKey.getBytes(StandardCharsets.UTF_8), provided.getBytes(StandardCharsets.UTF_8))) {
      throw new UnauthorizedException("Invalid master key.");
    }
  }

  public List<User> listUsers() {
    return userRepository.findAll();
  }

  // Issues a real session token for an existing account — this is what turns "recovery
  // access" into actually being able to use the app itself, without needing that account's
  // password. Reuses the exact same token shape login() issues, so from here on it's
  // indistinguishable from a normal login — the whole app just works.
  public Map.Entry<String, User> impersonate(String userId) {
    User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
    String token = jwtService.issue(user.getId(), user.getRole());
    return Map.entry(token, user);
  }

  public User createUser(String fullName, String email, String password, String role, String status) {
    String normalizedEmail = email == null ? "" : email.trim().toLowerCase();
    if (fullName == null || fullName.isBlank() || normalizedEmail.isEmpty()) {
      throw new BadRequestException("Full name and email are required.");
    }
    if (password == null || password.length() < 8) {
      throw new BadRequestException("Password must be at least 8 characters.");
    }
    userRepository
        .findByEmail(normalizedEmail)
        .ifPresent(
            u -> {
              throw new BadRequestException("An account with that email already exists.");
            });
    User user = new User();
    user.setId(UUID.randomUUID().toString());
    user.setFullName(fullName.trim());
    user.setEmail(normalizedEmail);
    user.setPasswordHash(passwordEncoder.encode(password));
    user.setRole("admin".equals(role) || "wholesaler".equals(role) ? role : "employee");
    user.setStatus("pending".equals(status) ? "pending" : "active");
    return userRepository.save(user);
  }

  public void deleteUser(String id) {
    if (!userRepository.existsById(id)) {
      throw new NotFoundException("User not found");
    }
    userRepository.deleteById(id);
  }

  public User updateRole(String id, String role) {
    if (!"admin".equals(role) && !"employee".equals(role) && !"wholesaler".equals(role)) {
      throw new BadRequestException("Role must be 'admin', 'employee', or 'wholesaler'.");
    }
    User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
    user.setRole(role);
    return userRepository.save(user);
  }

  public User resetPassword(String id, String newPassword) {
    if (newPassword == null || newPassword.length() < 8) {
      throw new BadRequestException("Password must be at least 8 characters.");
    }
    User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
    user.setPasswordHash(passwordEncoder.encode(newPassword));
    return userRepository.save(user);
  }

  public boolean getMaintenanceMode() {
    return getFlag().isMaintenanceMode();
  }

  public boolean setMaintenanceMode(boolean enabled) {
    SystemFlag flag = getFlag();
    flag.setMaintenanceMode(enabled);
    return systemFlagRepository.save(flag).isMaintenanceMode();
  }

  private SystemFlag getFlag() {
    return systemFlagRepository
        .findById("singleton")
        .orElseGet(
            () -> {
              SystemFlag flag = new SystemFlag();
              flag.setId("singleton");
              return systemFlagRepository.save(flag);
            });
  }
}
