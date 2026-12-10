package com.coworking.config;

import java.util.List;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.coworking.security.JwtAuthenticationFilter;

@Configuration
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;
        private final String allowedOrigin;

        public SecurityConfig(
                        JwtAuthenticationFilter jwtAuthenticationFilter,
                        @Value("${app.cors.allowed-origin}") String allowedOrigin) {

                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
                this.allowedOrigin = allowedOrigin;
        }

        @Bean
        SecurityFilterChain securityFilterChain(HttpSecurity http)
                        throws Exception {

                return http

                                .csrf(AbstractHttpConfigurer::disable)

                                .cors(Customizer.withDefaults())

                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(
                                                                SessionCreationPolicy.STATELESS))

                                .httpBasic(AbstractHttpConfigurer::disable)

                                .formLogin(AbstractHttpConfigurer::disable)

                                .exceptionHandling(exception -> exception
                                                .authenticationEntryPoint(
                                                                new HttpStatusEntryPoint(
                                                                                HttpStatus.UNAUTHORIZED)))

                                .authorizeHttpRequests(authorize -> authorize

                                                // ==========================================
                                                // TRATAMENTO DE ERROS
                                                // ==========================================

                                                .dispatcherTypeMatchers(
                                                                DispatcherType.ERROR)
                                                .permitAll()

                                                // ==========================================
                                                // CORS
                                                // ==========================================

                                                .requestMatchers(
                                                                HttpMethod.OPTIONS,
                                                                "/**")
                                                .permitAll()

                                                // ==========================================
                                                // ENDPOINTS PÚBLICOS
                                                // ==========================================

                                                .requestMatchers(
                                                                "/actuator/health",
                                                                "/actuator/info",
                                                                "/swagger-ui.html",
                                                                "/swagger-ui/**",
                                                                "/api-docs",
                                                                "/api-docs/**")
                                                .permitAll()

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/auth/login")
                                                .permitAll()

                                                // ==========================================
                                                // ADMINISTRAÇÃO
                                                // ==========================================

                                                .requestMatchers("/api/admin/**")
                                                .hasRole("ADMIN")

                                                // ==========================================
                                                // GERENCIAMENTO
                                                // ==========================================

                                                .requestMatchers("/api/management/**")
                                                .hasAnyRole("ADMIN", "MANAGER")

                                                // ==========================================
                                                // RESERVAS - CANCELAMENTO
                                                // ==========================================

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/reservations/*/cancel")
                                                .hasAnyRole("ADMIN", "MANAGER")

                                                // ==========================================
                                                // RESERVAS - CONSULTAS
                                                // ==========================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/reservations",
                                                                "/api/reservations/**")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "MANAGER",
                                                                "EMPLOYEE")

                                                // ==========================================
                                                // RESERVAS - CADASTRO E DISPONIBILIDADE
                                                // ==========================================

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/reservations",
                                                                "/api/reservations/availability")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "MANAGER",
                                                                "EMPLOYEE")

                                                // ==========================================
                                                // RESERVAS - EDIÇÃO
                                                // ==========================================

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/reservations/*")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "MANAGER",
                                                                "EMPLOYEE")

                                                // ==========================================
                                                // RESERVAS - CONFIRMAÇÃO E CONCLUSÃO
                                                // ==========================================

                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/reservations/*/confirm",
                                                                "/api/reservations/*/complete")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "MANAGER",
                                                                "EMPLOYEE")

                                                // ==========================================
                                                // RESERVAS - BLOQUEIO DE DEMAIS OPERAÇÕES
                                                // ==========================================

                                                .requestMatchers(
                                                                "/api/reservations",
                                                                "/api/reservations/**")
                                                .denyAll()

                                                // ==========================================
                                                // DEMAIS ENDPOINTS
                                                // ==========================================

                                                .anyRequest()
                                                .authenticated())

                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class)

                                .build();
        }

        @Bean
        PasswordEncoder passwordEncoder() {

                return new BCryptPasswordEncoder();
        }

        @Bean
        AuthenticationManager authenticationManager(
                        AuthenticationConfiguration configuration)
                        throws Exception {

                return configuration.getAuthenticationManager();
        }

        @Bean
        CorsConfigurationSource corsConfigurationSource() {

                CorsConfiguration configuration = new CorsConfiguration();

                configuration.setAllowedOrigins(
                                List.of(allowedOrigin));

                configuration.setAllowedMethods(
                                List.of(
                                                "GET",
                                                "POST",
                                                "PUT",
                                                "PATCH",
                                                "DELETE",
                                                "OPTIONS"));

                configuration.setAllowedHeaders(
                                List.of(
                                                "Authorization",
                                                "Content-Type",
                                                "Accept"));

                configuration.setAllowCredentials(true);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

                source.registerCorsConfiguration(
                                "/**",
                                configuration);

                return source;
        }
}