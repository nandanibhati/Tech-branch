package com.techbranch.dto;

public record SignupRequest(String fullName, String email, String password, String phone) {
}
