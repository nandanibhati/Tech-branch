package com.techbranch.dto;

import com.techbranch.entity.User;

public record AuthResponse(String token, User user) {
}
