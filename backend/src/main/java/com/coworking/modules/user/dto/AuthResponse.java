
package com.coworking.modules.user.dto;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresIn,
        AuthUserResponse user) {
}
