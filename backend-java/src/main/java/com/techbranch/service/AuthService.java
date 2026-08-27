package com.techbranch.service;

import com.techbranch.dto.AuthResponse;
import com.techbranch.dto.LoginRequest;
import com.techbranch.dto.SignupRequest;
import com.techbranch.entity.User;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.ForbiddenException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.exception.UnauthorizedException;
import com.techbranch.repository.UserRepository;
import com.techbranch.security.JwtService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

  // Not a real account's hash — just something bcrypt will happily spend its usual
  // ~tens-of-ms comparing against when the email doesn't exist, so an unknown-email
  // login fails in about the same time as a wrong-password one. Without this, the
  // early-out on `user == null` responds measurably faster and lets an attacker
  // enumerate registered emails by timing alone.
  private static final String DUMMY_PASSWORD_HASH =
      "$2a$12$CwTycUXWue0Thq9StjUM0uJ8yV/Fj4ZR/8/gd3.Rg.i4gRW3aXi9O";

  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;

  public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
  }

  public Object signup(SignupRequest request) {
    String fullName = trimOrEmpty(request.fullName());
    String email = trimOrEmpty(request.email()).toLowerCase();
    String password = request.password() == null ? "" : request.password();
    String phone = trimOrEmpty(request.phone());

    if (fullName.isEmpty() || email.isEmpty() || password.isEmpty()) {
      throw new BadRequestException("Full name, email and password are required.");
    }
    if (password.length() < 8) {
      throw new BadRequestException("Password must be at least 8 characters.");
    }

    // The first account ever created bootstraps as admin so there's a way into the
    // app; every signup after that is an employee by default. Role is never taken
    // from the request — a self-serve signup can't grant itself admin. New employee
    // accounts also start "pending" — they can't log in until an admin approves them,
    // so a public signup alone never grants staff access.
    boolean isFirstUser = userRepository.count() == 0;

    User user = new User();
    user.setId(UUID.randomUUID().toString());
    user.setFullName(fullName);
    user.setEmail(email);
    user.setPhone(phone.isEmpty() ? null : phone);
    user.setPasswordHash(passwordEncoder.encode(password));
    user.setRole(isFirstUser ? "admin" : "employee");
    user.setStatus(isFirstUser ? "active" : "pending");
    user = userRepository.save(user);

    if ("pending".equals(user.getStatus())) {
      return Map.of(
          "pending", true,
          "message", "Your account has been created and is awaiting admin approval before you can sign in.");
    }

    return new AuthResponse(jwtService.issue(user.getId(), user.getRole()), user);
  }

  public AuthResponse login(LoginRequest request) {
    String email = trimOrEmpty(request.email()).toLowerCase();
    String password = request.password() == null ? "" : request.password();

    User user = userRepository.findByEmail(email).orElse(null);
    boolean passwordMatches =
        passwordEncoder.matches(password, user != null ? user.getPasswordHash() : DUMMY_PASSWORD_HASH);
    boolean valid = user != null && passwordMatches;
    if (!valid) {
      throw new UnauthorizedException("Invalid email or password.");
    }
    if ("pending".equals(user.getStatus())) {
      throw new ForbiddenException("Your account is awaiting admin approval.");
    }

    return new AuthResponse(jwtService.issue(user.getId(), user.getRole()), user);
  }

  public User me(String userId) {
    return userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
  }

  public List<User> listPending() {
    return userRepository.findByStatusOrderByCreatedAtAsc("pending");
  }

  public User approve(String id) {
    User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("Account request not found"));
    user.setStatus("active");
    return userRepository.save(user);
  }

  public void reject(String id) {
    User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("Account request not found"));
    if (!"pending".equals(user.getStatus())) {
      throw new NotFoundException("Account request not found");
    }
    userRepository.delete(user);
  }

  private static String trimOrEmpty(String value) {
    return value == null ? "" : value.trim();
  }
}
