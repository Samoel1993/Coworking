
package com.coworking.modules.user.controller;

import com.coworking.modules.user.dto.AuthResponse;
import com.coworking.modules.user.dto.AuthUserResponse;
import com.coworking.modules.user.dto.LoginRequest;
import com.coworking.modules.user.entity.User;
import com.coworking.modules.user.repository.UserRepository;
import com.coworking.modules.user.service.AuthService;
import com.coworking.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(
            AuthService authService,
            UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public AuthUserResponse getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userRepository.findByEmailIgnoreCase(
                principal.getUsername()).orElseThrow(
                        () -> new IllegalStateException(
                                "Usuário autenticado não foi encontrado."));

        return AuthUserResponse.from(user);
    }
}
