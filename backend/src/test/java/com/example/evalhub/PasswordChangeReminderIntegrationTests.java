package com.example.evalhub;

import com.example.evalhub.entity.Role;
import com.example.evalhub.entity.User;
import com.example.evalhub.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PasswordChangeReminderIntegrationTests {

    private static final String EMAIL = "password-reminder@example.com";
    private static final String PASSWORD = "correct-password";

    @Autowired MockMvc mockMvc;
    @Autowired UserRepository userRepository;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    @Test
    void newAccountIsNotDue() throws Exception {
        MockCookie cookie = createAndLogin();

        mockMvc.perform(get("/api/auth/me").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordChangeDue").value(false))
                .andExpect(jsonPath("$.passwordChangedAt").isNotEmpty());
    }

    @Test
    void dueAfterSixMonthsAndDeferHidesItForThirtyDays() throws Exception {
        MockCookie cookie = createAndLogin();
        setColumns(Instant.now().minus(200, ChronoUnit.DAYS), null);

        mockMvc.perform(get("/api/auth/me").cookie(cookie))
                .andExpect(jsonPath("$.passwordChangeDue").value(true));

        mockMvc.perform(post("/api/auth/password/defer").cookie(cookie).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordChangeDue").value(false));

        entityManager.flush();
        entityManager.clear();
        Instant deferredUntil = userRepository.findByEmail(EMAIL).orElseThrow().getPasswordReminderDeferredUntil();
        assertThat(Duration.between(Instant.now(), deferredUntil))
                .isBetween(Duration.ofDays(29), Duration.ofDays(30));

        // 미뤄 둔 기한이 지나면 다시 안내한다.
        setColumns(Instant.now().minus(200, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.MINUTES));
        mockMvc.perform(get("/api/auth/me").cookie(cookie))
                .andExpect(jsonPath("$.passwordChangeDue").value(true));
    }

    @Test
    void changingPasswordResetsTheClock() throws Exception {
        MockCookie cookie = createAndLogin();
        setColumns(Instant.now().minus(200, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        mockMvc.perform(put("/api/auth/password").cookie(cookie).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword": "%s", "newPassword": "another-password"}
                                """.formatted(PASSWORD)))
                .andExpect(status().isOk());

        entityManager.flush();
        entityManager.clear();
        User user = userRepository.findByEmail(EMAIL).orElseThrow();
        assertThat(user.getPasswordChangedAt()).isAfter(Instant.now().minus(1, ChronoUnit.MINUTES));
        assertThat(user.getPasswordReminderDeferredUntil()).isNull();

        mockMvc.perform(get("/api/auth/me").cookie(cookie))
                .andExpect(jsonPath("$.passwordChangeDue").value(false));
    }

    @Test
    void deferRequiresLogin() throws Exception {
        mockMvc.perform(post("/api/auth/password/defer").with(csrf()))
                .andExpect(status().isUnauthorized());
    }

    private MockCookie createAndLogin() throws Exception {
        userRepository.saveAndFlush(new User(EMAIL, passwordEncoder.encode(PASSWORD), Role.MEMBER));
        var response = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "%s", "role": "MEMBER", "rememberMe": false}
                                """.formatted(EMAIL, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse();
        String header = response.getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(value -> value.startsWith("EVALHUB_ACCESS_TOKEN="))
                .findFirst()
                .orElseThrow();
        return MockCookie.parse(header);
    }

    private void setColumns(Instant changedAt, Instant deferredUntil) {
        entityManager.flush();
        jdbc.update("update users set password_changed_at = ?, password_reminder_deferred_until = ? where email = ?",
                Timestamp.from(changedAt), deferredUntil == null ? null : Timestamp.from(deferredUntil), EMAIL);
        entityManager.clear();
    }
}
