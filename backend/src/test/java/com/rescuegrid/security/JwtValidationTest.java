package com.rescuegrid.security;

import com.rescuegrid.config.JwtConfig;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;

import static org.junit.jupiter.api.Assertions.*;

class JwtValidationTest {

    private static final String ISSUER =
            "http://localhost:8084";

    // Test-only keys; never use these in production.
    private static final SecretKey TEST_KEY =
            new SecretKeySpec(
                    "rescuegrid-jwt-validation-test-key-2026"
                            .getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256"
            );

    private static final SecretKey OTHER_KEY =
            new SecretKeySpec(
                    "rescuegrid-different-signing-key-2026"
                            .getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256"
            );

    private JwtEncoder encoder;
    private JwtDecoder decoder;

    @BeforeEach
    void setUp() {
        JwtConfig config = new JwtConfig();

        encoder = config.jwtEncoder(TEST_KEY);
        decoder = config.jwtDecoder(TEST_KEY, ISSUER);
    }

    private String createToken(
            String issuer,
            Instant issuedAt,
            Instant expiresAt
    ) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject("7")
                .issuedAt(issuedAt)
                .expiresAt(expiresAt)
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        return encoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();
    }

    private String validToken() {
        Instant now = Instant.now();

        return createToken(
                ISSUER,
                now,
                now.plusSeconds(3600)
        );
    }

    @Test
    void validTokenShouldBeAccepted() {
        Jwt jwt = decoder.decode(validToken());

        assertEquals("7", jwt.getSubject());
        assertEquals(ISSUER, jwt.getIssuer().toString());
    }

    @Test
    void expiredTokenShouldBeRejected() {
        Instant now = Instant.now();

        String token = createToken(
                ISSUER,
                now.minusSeconds(7200),
                now.minusSeconds(300)
        );

        assertThrows(
                JwtException.class,
                () -> decoder.decode(token)
        );
    }

    @Test
    void modifiedSignatureShouldBeRejected() {
        String token = validToken();

        int lastDot = token.lastIndexOf('.');

        assertTrue(lastDot > 0);

        String signature = token.substring(lastDot + 1);

        char replacement =
                signature.charAt(0) == 'A' ? 'B' : 'A';

        String modifiedToken =
                token.substring(0, lastDot + 1)
                + replacement
                + signature.substring(1);

        assertThrows(
                JwtException.class,
                () -> decoder.decode(modifiedToken)
        );
    }

    @Test
    void incorrectIssuerShouldBeRejected() {
        Instant now = Instant.now();

        String token = createToken(
                "https://untrusted.example",
                now,
                now.plusSeconds(3600)
        );

        assertThrows(
                JwtException.class,
                () -> decoder.decode(token)
        );
    }

    @Test
    void incorrectSigningKeyShouldBeRejected() {
        JwtConfig config = new JwtConfig();

        JwtDecoder differentDecoder =
                config.jwtDecoder(OTHER_KEY, ISSUER);

        assertThrows(
                JwtException.class,
                () -> differentDecoder.decode(validToken())
        );
    }
}
