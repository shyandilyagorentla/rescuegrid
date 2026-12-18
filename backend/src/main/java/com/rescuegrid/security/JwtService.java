package com.rescuegrid.security;

import com.rescuegrid.entity.AppUser;

import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final Duration TOKEN_LIFETIME =
            Duration.ofHours(24);

    private final JwtEncoder encoder;
    private final String issuer;

    public JwtService(
            JwtEncoder encoder,
            @Value("${rescuegrid.jwt.issuer}") String issuer
    ) {
        this.encoder = encoder;
        this.issuer = issuer;
    }

    public IssuedToken issueToken(AppUser user) {

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(TOKEN_LIFETIME))
                .build();

        JwsHeader header = JwsHeader
                .with(MacAlgorithm.HS256)
                .build();

        String token = encoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();

        return new IssuedToken(
                token,
                TOKEN_LIFETIME.toSeconds()
        );
    }

    public record IssuedToken(
            String value,
            long expiresInSeconds
    ) {
    }
}
