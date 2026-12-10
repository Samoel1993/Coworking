
package com.coworking.modules.user.dto;

import com.coworking.modules.user.entity.User;

import java.util.UUID;

public record AuthUserResponse(
        UUID id,
        String fullName,
        String email,
        String role) {

    public static AuthUserResponse from(User user) {
        return new AuthUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name());
    }
}
