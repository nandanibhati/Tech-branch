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
import io.jsonwebtoken.JwtException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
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
  private final EmailService emailService;
  private final String frontendUrl;

  public AuthService(
      UserRepository userRepository,
      PasswordEncoder passwordEncoder,
      JwtService jwtService,
      EmailService emailService,
      @Value("${app.frontend-url}") String frontendUrl) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.emailService = emailService;
    this.frontendUrl = frontendUrl;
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

    // The first account ever created bootstraps as admin so there's a way into the app;
    // every signup after that picks between employee/wholesaler (defaulting to employee for
    // anything else, including "admin" itself — a self-serve signup can never grant admin).
    // Either way it starts "pending" — can't log in until an admin approves it, so public
    // signup alone never grants real access, wholesaler included.
    boolean isFirstUser = userRepository.count() == 0;
    String requestedRole = "wholesaler".equals(request.role()) ? "wholesaler" : "employee";

    User user = new User();
    user.setId(UUID.randomUUID().toString());
    user.setFullName(fullName);
    user.setEmail(email);
    user.setPhone(phone.isEmpty() ? null : phone);
    user.setPasswordHash(passwordEncoder.encode(password));
    user.setRole(isFirstUser ? "admin" : requestedRole);
    user.setStatus(isFirstUser ? "active" : "pending");
    user = userRepository.save(user);

    if ("pending".equals(user.getStatus())) {
      return Map.of(
          "pending", true,
          "message", "Your account has been created and is awaiting admin approval before you can sign in.");
    }

    return new AuthResponse(jwtService.issue(user.getId(), user.getRole()), user);
  }

  // Admin-provisioned accounts (ROLE_ADMIN gated at the controller) — for wholesalers
  // specifically, since they have no self-serve signup path at all, but also usable for a
  // staff account an admin wants active immediately without the public signup+approval
  // round-trip. Unlike signup(), role comes from the request — the ADMIN-only gate is what
  // makes that safe.
  public User createAccount(String fullName, String email, String password, String role) {
    String normalizedFullName = trimOrEmpty(fullName);
    String normalizedEmail = trimOrEmpty(email).toLowerCase();
    if (normalizedFullName.isEmpty() || normalizedEmail.isEmpty()) {
      throw new BadRequestException("Full name and email are required.");
    }
    if (password == null || password.length() < 8) {
      throw new BadRequestException("Password must be at least 8 characters.");
    }
    if (!"admin".equals(role) && !"employee".equals(role) && !"wholesaler".equals(role)) {
      throw new BadRequestException("Role must be 'admin', 'employee', or 'wholesaler'.");
    }
    userRepository
        .findByEmail(normalizedEmail)
        .ifPresent(
            u -> {
              throw new BadRequestException("An account with that email already exists.");
            });
    User user = new User();
    user.setId(UUID.randomUUID().toString());
    user.setFullName(normalizedFullName);
    user.setEmail(normalizedEmail);
    user.setPasswordHash(passwordEncoder.encode(password));
    user.setRole(role);
    user.setStatus("active");
    return userRepository.save(user);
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

  // Always behaves identically whether or not the email is registered (same response,
  // same rough timing either way) so this can't be used to enumerate accounts. Only
  // active accounts get an email — a pending signup resetting their own password
  // wouldn't help them (they still can't log in until approved), and doing nothing here
  // avoids a confusing "reset link" landing before that.
  public void forgotPassword(String email) {
    String normalized = trimOrEmpty(email).toLowerCase();
    User user = userRepository.findByEmail(normalized).orElse(null);
    if (user != null && "active".equals(user.getStatus())) {
      String token = jwtService.issueResetToken(user.getId());
      emailService.sendPasswordReset(user.getEmail(), frontendUrl + "/reset-password?token=" + token);
    }
  }

  public void resetPasswordWithToken(String token, String newPassword) {
    String userId;
    try {
      userId = jwtService.verifyResetToken(token);
    } catch (JwtException e) {
      throw new BadRequestException("This reset link is invalid or has expired.");
    }
    if (newPassword == null || newPassword.length() < 8) {
      throw new BadRequestException("Password must be at least 8 characters.");
    }
    User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
    user.setPasswordHash(passwordEncoder.encode(newPassword));
    userRepository.save(user);
  }

  public User me(String userId) {
    return userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
  }

  public List<User> listPending() {
    return userRepository.findByStatusOrderByCreatedAtAsc("pending");
  }

  // The Employees page's "Role" field (Admin/Technician/Sales/...) is a free-text job-title
  // label, entirely separate from this — a user's *actual* access role was previously only
  // ever set once, at signup (first-user-ever bootstraps admin, everyone else is always
  // "employee" forever), with no way to change it afterward short of editing the database
  // directly. This is that missing piece: an admin can promote/demote any other account.
  // Self-role-change is blocked so an admin can't accidentally lock themselves out down to
  // employee with no other admin around to undo it.
  public List<User> listAll() {
    return userRepository.findAll();
  }

  // Passwords are one-way hashed (bcrypt) — there's no way to "look up" a forgotten one,
  // for the account holder or an admin. Until there's a self-serve Forgot Password flow
  // (blocked on email sending being set up), this is the only way an admin can get a
  // locked-out user back in: set them a new one directly.
  public User resetPassword(String id, String newPassword) {
    if (newPassword == null || newPassword.length() < 8) {
      throw new BadRequestException("Password must be at least 8 characters.");
    }
    User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
    user.setPasswordHash(passwordEncoder.encode(newPassword));
    return userRepository.save(user);
  }

  public User updateRole(String id, String role, String actingUserId) {
    if (!"admin".equals(role) && !"employee".equals(role) && !"wholesaler".equals(role)) {
      throw new BadRequestException("Role must be 'admin', 'employee', or 'wholesaler'.");
    }
    if (id.equals(actingUserId)) {
      throw new BadRequestException("You can't change your own role.");
    }
    User user = userRepository.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
    user.setRole(role);
    return userRepository.save(user);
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
