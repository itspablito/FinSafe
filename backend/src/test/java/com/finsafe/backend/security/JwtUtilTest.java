package com.finsafe.backend.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private static final String SECRETO = "clave-de-prueba-de-al-menos-32-caracteres!";

    @Test
    void generaUnTokenValidoConElIdDelUsuario() {
        JwtUtil jwt = new JwtUtil(SECRETO);
        String token = jwt.generarToken(7L, "ana@mail.com");

        assertTrue(jwt.validarToken(token));
        assertEquals(7L, jwt.extraerUsuarioId(token));
    }

    @Test
    void conLaMismaClaveOtraInstanciaAceptaElToken() {
        String token = new JwtUtil(SECRETO).generarToken(7L, "ana@mail.com");

        assertTrue(new JwtUtil(SECRETO).validarToken(token));
    }

    @Test
    void rechazaUnTokenFirmadoConOtraClave() {
        String token = new JwtUtil(SECRETO).generarToken(7L, "ana@mail.com");

        assertFalse(new JwtUtil("otra-clave-distinta-tambien-de-32-caracteres").validarToken(token));
    }

    @Test
    void rechazaUnTokenAlteradoOVacio() {
        JwtUtil jwt = new JwtUtil(SECRETO);
        String token = jwt.generarToken(7L, "ana@mail.com");

        assertFalse(jwt.validarToken(token + "x"));
        assertFalse(jwt.validarToken(""));
    }

    @Test
    void sinClaveOConClaveCortaUsaUnaAleatoriaPorInstancia() {
        // Funciona, pero cada arranque (instancia) tiene su propia clave: los tokens no sobreviven
        JwtUtil primera = new JwtUtil("");
        JwtUtil segunda = new JwtUtil("corta");
        String token = primera.generarToken(1L, "ana@mail.com");

        assertTrue(primera.validarToken(token));
        assertFalse(segunda.validarToken(token));
        assertFalse(new JwtUtil(null).validarToken(new JwtUtil(null).generarToken(1L, "x")));
    }
}
