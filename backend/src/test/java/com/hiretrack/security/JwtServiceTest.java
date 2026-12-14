package com.hiretrack.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class JwtServiceTest {

    @Test
    void createsAndValidatesTokenForSubject() {
        JwtService jwtService = new JwtService("a-secure-test-secret-that-is-at-least-32-chars", 3600);
        String token = jwtService.createToken("user@example.com");

        assertThat(jwtService.isValid(token, "user@example.com")).isTrue();
        assertThat(jwtService.isValid(token, "other@example.com")).isFalse();
    }
}
