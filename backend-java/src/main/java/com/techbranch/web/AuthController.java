package com.techbranch.web;

import com.techbranch.dto.LoginRequest;
import com.techbranch.dto.SignupRequest;
import com.techbranch.entity.User;
import com.techbranch.service.AuthService;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final AuthService authService;

  public AuthController(AuthService authService) {
    this.authService = authService;
  }

  @PostMapping("/signup")
  @ResponseStatus(HttpStatus.CREATED)
  public Object signup(@RequestBody SignupRequest request) {
    return authService.signup(request);
  }

  @PostMapping("/login")
  public Object login(@RequestBody LoginRequest request) {
    return authService.login(request);
  }

  @PostMapping("/forgot-password")
  public Map<String, String> forgotPassword(@RequestBody Map<String, String> body) {
    authService.forgotPassword(body.get("email"));
    return Map.of("message", "If that email is registered, a reset link has been sent.");
  }

  @PostMapping("/reset-password")
  public Map<String, String> resetPasswordWithToken(@RequestBody Map<String, String> body) {
    authService.resetPasswordWithToken(body.get("token"), body.get("password"));
    return Map.of("message", "Password reset — you can now log in.");
  }

  @GetMapping("/me")
  public Map<String, User> me(Principal principal) {
    return Map.of("user", authService.me(principal.getName()));
  }

  @GetMapping("/pending")
  public List<User> listPending() {
    return authService.listPending();
  }

  @PostMapping("/pending/{id}/approve")
  public User approve(@PathVariable String id) {
    return authService.approve(id);
  }

  @DeleteMapping("/pending/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void reject(@PathVariable String id) {
    authService.reject(id);
  }

  @GetMapping("/users")
  public List<User> listUsers() {
    return authService.listAll();
  }

  @PostMapping("/accounts")
  @ResponseStatus(HttpStatus.CREATED)
  public User createAccount(@RequestBody Map<String, String> body) {
    return authService.createAccount(body.get("fullName"), body.get("email"), body.get("password"), body.get("role"));
  }

  @PatchMapping("/users/{id}/role")
  public User updateRole(@PathVariable String id, @RequestBody Map<String, String> body, Principal principal) {
    return authService.updateRole(id, body.get("role"), principal.getName());
  }

  @PatchMapping("/users/{id}/password")
  public User resetPassword(@PathVariable String id, @RequestBody Map<String, String> body) {
    return authService.resetPassword(id, body.get("password"));
  }
}
