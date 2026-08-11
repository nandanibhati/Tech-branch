package com.techbranch.service;

import com.techbranch.dto.AuthResponse;
import com.techbranch.dto.LoginRequest;
import com.techbranch.dto.SignupRequest;
import com.techbranch.entity.User;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.exception.UnauthorizedException;
import com.techbranch.repository.UserRepository;
import com.techbranch.security.JwtService;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;

  public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
  }

  public AuthResponse signup(SignupRequest request) {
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
    // from the request — a self-serve signup can't grant itself admin.
    boolean isFirstUser = userRepository.count() == 0;

    User user = new User();
    user.setId(UUID.randomUUID().toString());
    user.setFullName(fullName);
    user.setEmail(email);
    user.setPhone(phone.isEmpty() ? null : phone);
    user.setPasswordHash(passwordEncoder.encode(password));
    user.setRole(isFirstUser ? "admin" : "employee");
    user = userRepository.save(user);

    return new AuthResponse(jwtService.issue(user.getId(), user.getRole()), user);
  }

  public AuthResponse login(LoginRequest request) {
    String email = trimOrEmpty(request.email()).toLowerCase();
    String password = request.password() == null ? "" : request.password();

    User user = userRepository.findByEmail(email).orElse(null);
    boolean valid = user != null && passwordEncoder.matches(password, user.getPasswordHash());
    if (!valid) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    return new AuthResponse(jwtService.issue(user.getId(), user.getRole()), user);
  }

  public User me(String userId) {
    return userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
  }

  private static String trimOrEmpty(String value) {
    return value == null ? "" : value.trim();
  }
}
