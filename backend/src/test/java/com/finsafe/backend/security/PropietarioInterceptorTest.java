package com.finsafe.backend.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.HandlerMapping;

import java.util.Collections;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PropietarioInterceptorTest {

    private final PropietarioInterceptor interceptor = new PropietarioInterceptor();

    @AfterEach
    void limpiar() {
        SecurityContextHolder.clearContext();
    }

    private static void autenticarComo(Long usuarioId) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuarioId, null, Collections.emptyList()));
    }

    private static MockHttpServletRequest peticion(String uri, Map<String, String> variables) {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", uri);
        req.setAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE, variables);
        return req;
    }

    @Test
    void dejaPasarAlDuenoDeLosDatos() throws Exception {
        autenticarComo(5L);
        MockHttpServletResponse resp = new MockHttpServletResponse();

        assertTrue(interceptor.preHandle(peticion("/api/transacciones/usuario/5", Map.of("usuarioId", "5")), resp, null));
        assertEquals(200, resp.getStatus());
    }

    @Test
    void rechazaConMensajeSiElIdDeLaUrlEsDeOtroUsuario() throws Exception {
        autenticarComo(5L);
        MockHttpServletResponse resp = new MockHttpServletResponse();

        assertFalse(interceptor.preHandle(peticion("/api/dashboard/usuario/9", Map.of("usuarioId", "9")), resp, null));
        assertEquals(403, resp.getStatus());
        assertEquals(PropietarioInterceptor.MENSAJE, resp.getContentAsString());
    }

    @Test
    void compruebaElSolicitanteDeLosGastosDeGrupo() throws Exception {
        autenticarComo(5L);
        Map<String, String> vars = Map.of("grupoId", "3", "usuarioSolicitanteId", "9");

        assertFalse(interceptor.preHandle(peticion("/api/grupos/3/gastos/usuario/9", vars),
                new MockHttpServletResponse(), null));
    }

    @Test
    void compruebaElIdDelPerfilSoloEnLasRutasDeUsuarios() throws Exception {
        autenticarComo(5L);

        assertFalse(interceptor.preHandle(peticion("/api/usuarios/9", Map.of("id", "9")),
                new MockHttpServletResponse(), null));
        assertTrue(interceptor.preHandle(peticion("/api/usuarios/5", Map.of("id", "5")),
                new MockHttpServletResponse(), null));
        // {id} fuera de /api/usuarios no es un id de usuario
        assertNull(PropietarioInterceptor.idDeUsuarioEnRuta(Map.of("id", "9"), "/api/otra/9"));
    }

    @Test
    void ignoraLasRutasSinIdDeUsuario() throws Exception {
        assertTrue(interceptor.preHandle(peticion("/api/usuarios/login", Map.of()), new MockHttpServletResponse(), null));
        assertTrue(interceptor.preHandle(new MockHttpServletRequest("POST", "/api/usuarios/registro"),
                new MockHttpServletResponse(), null));
    }

    @Test
    void sinAutenticacionNoDejaPasarANingunId() throws Exception {
        assertFalse(interceptor.preHandle(peticion("/api/presupuestos/usuario/5", Map.of("usuarioId", "5")),
                new MockHttpServletResponse(), null));
    }
}
