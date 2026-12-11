package com.finsafe.backend.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;

@Component
public class JwtUtil {

    private static final Logger log = LoggerFactory.getLogger(JwtUtil.class);
    private static final long EXPIRATION_TIME = 86400000L; // 24 horas en milisegundos
    private static final int BYTES_MINIMOS = 32; // HS256 exige una clave de al menos 256 bits
    static final String CLAIM_USUARIO = "usuarioId";

    private final SecretKey clave;

    /**
     * La clave de firma llega por la variable de entorno JWT_SECRET (propiedad finsafe.jwt.secreto)
     * y nunca se escribe en el código (riesgo R2). Si falta o es corta, se genera una aleatoria:
     * el backend funciona, pero las sesiones se invalidan en cada reinicio.
     */
    public JwtUtil(@Value("${finsafe.jwt.secreto:}") String secreto) {
        byte[] bytes = secreto == null ? new byte[0] : secreto.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < BYTES_MINIMOS) {
            log.warn("JWT_SECRET no está definida o tiene menos de {} bytes: se usa una clave aleatoria "
                    + "y las sesiones se cerrarán al reiniciar el backend", BYTES_MINIMOS);
            bytes = new byte[BYTES_MINIMOS];
            new SecureRandom().nextBytes(bytes);
        }
        this.clave = Keys.hmacShaKeyFor(bytes);
    }

    public String generarToken(Long usuarioId, String correo) {
        return Jwts.builder()
                .subject(correo)
                .claim(CLAIM_USUARIO, usuarioId)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))
                .signWith(clave)
                .compact();
    }

    /** Id del usuario dueño del token (claim usuarioId), o null si el token no lo trae. */
    public Long extraerUsuarioId(String token) {
        Number id = extraerClaims(token).get(CLAIM_USUARIO, Number.class);
        return id == null ? null : id.longValue();
    }

    public boolean validarToken(String token) {
        try {
            Claims claims = extraerClaims(token);
            return !claims.getExpiration().before(new Date());
        } catch (Exception e) {
            return false;
        }
    }

    private Claims extraerClaims(String token) {
        return Jwts.parser()
                .verifyWith(clave)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
