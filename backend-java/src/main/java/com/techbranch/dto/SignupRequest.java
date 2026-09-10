package com.techbranch.dto;

// role is optional and only ever narrows what a self-signup can become — see
// AuthService.signup for the actual allowlist (never "admin").
public record SignupRequest(String fullName, String email, String password, String phone, String role) {
}
