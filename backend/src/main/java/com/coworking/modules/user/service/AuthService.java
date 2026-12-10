
package com.coworking.modules.user.service;

import com.coworking.modules.user.dto.AuthResponse;
import com.coworking.modules.user.dto.AuthUserResponse;
import com.coworking.modules.user.dto.LoginRequest;
import com.coworking.modules.user.entity.User;
import com.coworking.modules.user.repository.UserRepository;
import com.coworking.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final long expirationMs;

    public AuthService(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            JwtService jwtService,
            @Value("${app.jwt.expiration-ms}") long expirationMs) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.expirationMs = expirationMs;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.email(),
                        request.password()));

        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new IllegalStateException(
                        "Usuário autenticado não foi encontrado."));

        String token = jwtService.generateToken(user);

        return new AuthResponse(
                token,
                "Bearer",
                expirationMs / 1000,
                AuthUserResponse.from(user));
    }
}
