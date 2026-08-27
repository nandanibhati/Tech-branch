package com.techbranch.web;

import com.techbranch.entity.User;
import com.techbranch.service.MasterService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// Every endpoint here checks the shared master key itself (not Spring Security roles, not a
// user session) — see MasterService's class comment for why. SecurityConfig permits this whole
// path and JwtAuthFilter skips it, since the key check IS the auth check.
@RestController
@RequestMapping("/api/master")
public class MasterController {

  private final MasterService masterService;

  public MasterController(MasterService masterService) {
    this.masterService = masterService;
  }

  @GetMapping("/users")
  public List<User> listUsers(@RequestHeader("X-Master-Key") String key) {
    masterService.checkKey(key);
    return masterService.listUsers();
  }

  @PostMapping("/users/{id}/impersonate")
  public Map<String, Object> impersonate(@RequestHeader("X-Master-Key") String key, @PathVariable String id) {
    masterService.checkKey(key);
    var result = masterService.impersonate(id);
    return Map.of("token", result.getKey(), "user", result.getValue());
  }

  @PostMapping("/users")
  @ResponseStatus(HttpStatus.CREATED)
  public User createUser(@RequestHeader("X-Master-Key") String key, @RequestBody Map<String, String> body) {
    masterService.checkKey(key);
    return masterService.createUser(
        body.get("fullName"), body.get("email"), body.get("password"), body.get("role"), body.get("status"));
  }

  @DeleteMapping("/users/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deleteUser(@RequestHeader("X-Master-Key") String key, @PathVariable String id) {
    masterService.checkKey(key);
    masterService.deleteUser(id);
  }

  @PatchMapping("/users/{id}/role")
  public User updateRole(
      @RequestHeader("X-Master-Key") String key, @PathVariable String id, @RequestBody Map<String, String> body) {
    masterService.checkKey(key);
    return masterService.updateRole(id, body.get("role"));
  }

  @PatchMapping("/users/{id}/password")
  public User resetPassword(
      @RequestHeader("X-Master-Key") String key, @PathVariable String id, @RequestBody Map<String, String> body) {
    masterService.checkKey(key);
    return masterService.resetPassword(id, body.get("password"));
  }

  @GetMapping("/maintenance")
  public Map<String, Boolean> getMaintenance(@RequestHeader("X-Master-Key") String key) {
    masterService.checkKey(key);
    return Map.of("enabled", masterService.getMaintenanceMode());
  }

  @PatchMapping("/maintenance")
  public Map<String, Boolean> setMaintenance(
      @RequestHeader("X-Master-Key") String key, @RequestBody Map<String, Boolean> body) {
    masterService.checkKey(key);
    boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
    return Map.of("enabled", masterService.setMaintenanceMode(enabled));
  }
}
