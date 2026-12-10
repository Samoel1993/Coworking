package com.coworking.modules.reservation.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.coworking.modules.customer.entity.Customer;
import com.coworking.modules.customer.entity.CustomerType;
import com.coworking.modules.customer.repository.CustomerRepository;
import com.coworking.modules.reservation.dto.ReservationRequest;
import com.coworking.modules.reservation.dto.ReservationResponse;
import com.coworking.modules.reservation.entity.Reservation;
import com.coworking.modules.reservation.entity.ReservationPricingType;
import com.coworking.modules.reservation.entity.ReservationStatus;
import com.coworking.modules.reservation.repository.ReservationRepository;
import com.coworking.modules.reservation.service.ReservationService;
import com.coworking.modules.space.entity.Space;
import com.coworking.modules.space.entity.SpaceType;
import com.coworking.modules.space.entity.SpaceUnit;
import com.coworking.modules.space.repository.SpaceRepository;
import com.coworking.modules.space.repository.SpaceUnitRepository;
import com.coworking.modules.user.entity.User;
import com.coworking.modules.user.entity.UserRole;
import com.coworking.modules.user.repository.UserRepository;
import com.coworking.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Base64;

@Testcontainers
@ActiveProfiles("test")
@SpringBootTest
@AutoConfigureMockMvc
class ReservationSecurityIntegrationTest {

    @SuppressWarnings("resource")
    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("coworking_security_test")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void configureDatabase(
            DynamicPropertyRegistry registry) {

        registry.add(
                "spring.datasource.url",
                postgres::getJdbcUrl);

        registry.add(
                "spring.datasource.username",
                postgres::getUsername);

        registry.add(
                "spring.datasource.password",
                postgres::getPassword);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private SpaceRepository spaceRepository;

    @Autowired
    private SpaceUnitRepository spaceUnitRepository;

    @Autowired
    private ReservationService reservationService;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    private static final String BASE_URL = "/api/reservations";

    private static final String TEST_PASSWORD = "SenhaFicticiaTeste123!";

    private Customer customer;

    private SpaceUnit spaceUnit;

    private OffsetDateTime startAt;

    private OffsetDateTime endAt;

    // ==========================================
    // PREPARACAO DOS DADOS
    // ==========================================

    @BeforeEach
    void setUp() {

        int sequence = SEQUENCE.incrementAndGet();

        customer = customerRepository.saveAndFlush(
                new Customer(
                        CustomerType.PF,
                        "Cliente Security " + sequence,
                        String.format("%011d", sequence),
                        null,
                        null,
                        "Cliente ficticio"));

        Space space = spaceRepository.saveAndFlush(
                new Space(
                        "Espaco Security " + sequence,
                        "Espaco para testes de seguranca",
                        SpaceType.MEETING_ROOM,
                        "Ambiente de testes"));

        spaceUnit = spaceUnitRepository.saveAndFlush(
                new SpaceUnit(
                        space,
                        "Unidade Security " + sequence,
                        "Unidade para testes",
                        6,
                        new BigDecimal("100.00"),
                        new BigDecimal("500.00")));

        startAt = OffsetDateTime.now()
                .plusDays(2)
                .withNano(0);

        endAt = startAt.plusHours(2);
    }

    // ==========================================
    // METODOS AUXILIARES
    // ==========================================

    private User createUser(UserRole role) {

        String email = role.name().toLowerCase()
                + "-"
                + UUID.randomUUID()
                + "@teste.example";

        User user = new User(
                "Usuario Teste " + role.name(),
                email,
                passwordEncoder.encode(TEST_PASSWORD),
                role);

        return userRepository.saveAndFlush(user);
    }

    private String generateToken(UserRole role) {

        User user = createUser(role);

        return jwtService.generateToken(user);
    }

    private String bearer(String token) {

        return "Bearer " + token;
    }

    private ReservationResponse createReservation() {

        ReservationRequest request = new ReservationRequest(
                customer.getId(),
                spaceUnit.getId(),
                startAt,
                endAt,
                ReservationPricingType.HOURLY,
                "Reserva para teste de seguranca");

        return reservationService.create(request);
    }

    // ==========================================
    // 1. REQUISICAO SEM AUTENTICACAO
    // ==========================================

    @Test
    void shouldRejectUnauthenticatedRequest()
            throws Exception {

        mockMvc.perform(
                get(BASE_URL))
                .andExpect(status().isUnauthorized());
    }

    // ==========================================
    // 2. TOKEN INVALIDO
    // ==========================================

    @Test
    void shouldRejectInvalidToken()
            throws Exception {

        mockMvc.perform(
                get(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer("token-invalido")))
                .andExpect(status().isUnauthorized());
    }

    // ==========================================
    // 3. USUARIO INATIVO
    // ==========================================

    @Test
    void shouldRejectInactiveUser()
            throws Exception {

        User user = createUser(UserRole.EMPLOYEE);

        String token = jwtService.generateToken(user);

        user.setActive(false);

        userRepository.saveAndFlush(user);

        mockMvc.perform(
                get(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isUnauthorized());
    }

    // ==========================================
    // 4. CONSULTA POR TODOS OS PERFIS
    // ==========================================

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldAllowAllRolesToListReservations(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        mockMvc.perform(
                get(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    // ==========================================
    // 5. EXCLUSAO PROIBIDA PARA TODOS
    // ==========================================

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldDenyDeletionForAllRoles(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        ReservationResponse reservation = createReservation();

        mockMvc.perform(
                delete(
                        BASE_URL + "/{id}",
                        reservation.id())
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isForbidden());

        ReservationResponse persisted = reservationService.findById(
                reservation.id());

        assertEquals(
                ReservationStatus.PENDING,
                persisted.status());
    }

    // ==========================================
    // 6. CANCELAMENTO ADMIN E MANAGER
    // ==========================================

    @ParameterizedTest
    @EnumSource(value = UserRole.class, names = { "ADMIN", "MANAGER" })
    void shouldAllowAdminAndManagerToCancel(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        ReservationResponse reservation = createReservation();

        mockMvc.perform(
                patch(
                        BASE_URL + "/{id}/cancel",
                        reservation.id())
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token))
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "reason": "Cancelamento autorizado"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.status")
                                .value("CANCELLED"))
                .andExpect(
                        jsonPath("$.cancellationReason")
                                .value("Cancelamento autorizado"));

        ReservationResponse persisted = reservationService.findById(
                reservation.id());

        assertEquals(
                ReservationStatus.CANCELLED,
                persisted.status());

        assertNotNull(persisted.cancelledAt());
    }

    // ==========================================
    // 7. CANCELAMENTO PROIBIDO PARA EMPLOYEE
    // ==========================================

    @Test
    void shouldDenyEmployeeCancellation()
            throws Exception {

        String token = generateToken(UserRole.EMPLOYEE);

        ReservationResponse reservation = createReservation();

        mockMvc.perform(
                patch(
                        BASE_URL + "/{id}/cancel",
                        reservation.id())
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token))
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "reason": "Tentativa nao autorizada"
                                }
                                """))
                .andExpect(status().isForbidden());

        ReservationResponse persisted = reservationService.findById(
                reservation.id());

        assertEquals(
                ReservationStatus.PENDING,
                persisted.status());

        assertNull(persisted.cancelledAt());

        assertNull(persisted.cancellationReason());
    }

    @Test
    private String reservationJson(
            OffsetDateTime start,
            OffsetDateTime end) {

        return """
                {
                    "customerId": "%s",
                    "spaceUnitId": "%s",
                    "startAt": "%s",
                    "endAt": "%s",
                    "pricingType": "HOURLY",
                    "notes": "Teste de seguranca REST"
                }
                """.formatted(
                customer.getId(),
                spaceUnit.getId(),
                start,
                end);
    }

    @Test
    private Reservation createFinishedReservation() {

        OffsetDateTime pastStart = OffsetDateTime.now()
                .minusHours(4)
                .withNano(0);

        OffsetDateTime pastEnd = pastStart.plusHours(2);

        Reservation reservation = new Reservation(
                customer,
                spaceUnit,
                pastStart,
                pastEnd,
                ReservationPricingType.HOURLY,
                new BigDecimal("100.00"),
                new BigDecimal("200.00"),
                "Reserva encerrada para teste REST");

        reservation.confirm();

        return reservationRepository.saveAndFlush(
                reservation);
    }

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldAllowAllRolesToCheckAvailability(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        String body = """
                {
                    "spaceUnitId": "%s",
                    "startAt": "%s",
                    "endAt": "%s"
                }
                """.formatted(
                spaceUnit.getId(),
                startAt,
                endAt);

        mockMvc.perform(
                post(BASE_URL + "/availability")
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token))
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.available")
                                .value(true));
    }

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldAllowAllRolesToCreateReservation(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        mockMvc.perform(
                post(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token))
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                reservationJson(
                                        startAt,
                                        endAt)))
                .andExpect(status().isCreated())
                .andExpect(
                        jsonPath("$.id").exists())
                .andExpect(
                        jsonPath("$.status")
                                .value("PENDING"))
                .andExpect(
                        jsonPath("$.totalAmount")
                                .value(200.00));

        var persisted = reservationService.findBySpaceUnit(
                spaceUnit.getId());

        assertEquals(1, persisted.size());

        assertEquals(
                ReservationStatus.PENDING,
                persisted.get(0).status());
    }

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldAllowAllRolesToUpdateReservation(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        ReservationResponse reservation = createReservation();

        OffsetDateTime newEnd = endAt.plusHours(1);

        mockMvc.perform(
                put(
                        BASE_URL + "/{id}",
                        reservation.id())
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token))
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                reservationJson(
                                        startAt,
                                        newEnd)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.status")
                                .value("PENDING"))
                .andExpect(
                        jsonPath("$.totalAmount")
                                .value(300.00));

        ReservationResponse persisted = reservationService.findById(
                reservation.id());

        assertEquals(
                newEnd.toInstant(),
                persisted.endAt().toInstant());

        assertEquals(
                new BigDecimal("300.00"),
                persisted.totalAmount());
    }

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldAllowAllRolesToConfirmReservation(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        ReservationResponse reservation = createReservation();

        mockMvc.perform(
                patch(
                        BASE_URL + "/{id}/confirm",
                        reservation.id())
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.status")
                                .value("CONFIRMED"));

        ReservationResponse persisted = reservationService.findById(
                reservation.id());

        assertEquals(
                ReservationStatus.CONFIRMED,
                persisted.status());
    }

    @ParameterizedTest
    @EnumSource(UserRole.class)
    void shouldAllowAllRolesToCompleteReservation(
            UserRole role)
            throws Exception {

        String token = generateToken(role);

        Reservation reservation = createFinishedReservation();

        mockMvc.perform(
                patch(
                        BASE_URL + "/{id}/complete",
                        reservation.getId())
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.status")
                                .value("COMPLETED"))
                .andExpect(
                        jsonPath("$.totalAmount")
                                .value(200.00));

        ReservationResponse persisted = reservationService.findById(
                reservation.getId());

        assertEquals(
                ReservationStatus.COMPLETED,
                persisted.status());

        assertEquals(
                new BigDecimal("200.00"),
                persisted.totalAmount());
    }

    private String loginJson(
            String email,
            String password) {

        return """
                {
                    "email": "%s",
                    "password": "%s"
                }
                """.formatted(email, password);
    }

    @Test
    void shouldAuthenticateWithValidCredentials()
            throws Exception {

        User user = createUser(UserRole.ADMIN);

        String response = mockMvc.perform(
                post("/api/auth/login")
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                loginJson(
                                        user.getEmail(),
                                        TEST_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.token").isNotEmpty())
                .andExpect(
                        jsonPath("$.tokenType")
                                .value("Bearer"))
                .andExpect(
                        jsonPath("$.user.email")
                                .value(user.getEmail()))
                .andExpect(
                        jsonPath("$.user.role")
                                .value("ADMIN"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String token = objectMapper
                .readTree(response)
                .get("token")
                .asText();

        assertFalse(token.isBlank());

        mockMvc.perform(
                get("/api/auth/me")
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.email")
                                .value(user.getEmail()))
                .andExpect(
                        jsonPath("$.role")
                                .value("ADMIN"));

        mockMvc.perform(
                get(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(token)))
                .andExpect(status().isOk());
    }

    @Test
    void shouldRejectIncorrectPassword()
            throws Exception {

        User user = createUser(UserRole.ADMIN);

        mockMvc.perform(
                post("/api/auth/login")
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                loginJson(
                                        user.getEmail(),
                                        "SenhaIncorreta123!")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectNonexistentUser()
            throws Exception {

        String email = UUID.randomUUID()
                + "@teste.example";

        mockMvc.perform(
                post("/api/auth/login")
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                loginJson(
                                        email,
                                        TEST_PASSWORD)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectInactiveUserLogin()
            throws Exception {

        User user = createUser(UserRole.EMPLOYEE);

        user.setActive(false);

        userRepository.saveAndFlush(user);

        mockMvc.perform(
                post("/api/auth/login")
                        .contentType(
                                MediaType.APPLICATION_JSON)
                        .content(
                                loginJson(
                                        user.getEmail(),
                                        TEST_PASSWORD)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectExpiredToken()
            throws Exception {

        User user = createUser(UserRole.ADMIN);

        JwtService expiredJwtService = new JwtService(
                jwtSecret,
                -60_000L);

        String expiredToken = expiredJwtService.generateToken(user);

        mockMvc.perform(
                get(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(expiredToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectTokenWithInvalidSignature()
            throws Exception {

        User user = createUser(UserRole.ADMIN);

        String differentSecret = Base64
                .getEncoder()
                .encodeToString(
                        io.jsonwebtoken.Jwts.SIG.HS256
                                .key()
                                .build()
                                .getEncoded());

        assertNotEquals(jwtSecret, differentSecret);

        JwtService differentJwtService = new JwtService(
                differentSecret,
                3_600_000L);

        String invalidToken = differentJwtService.generateToken(user);

        mockMvc.perform(
                get(BASE_URL)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                bearer(invalidToken)))
                .andExpect(status().isUnauthorized());
    }
}