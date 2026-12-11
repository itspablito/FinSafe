package com.finsafe.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * Riesgo R4 / defecto D1: el token ya prueba QUIÉN llama; aquí se comprueba que solo acceda a
 * SUS datos. Si el id de usuario de la URL no es el dueño del token, responde 403 con un mensaje
 * (el frontend lo muestra como regla de negocio, sin cerrar la sesión).
 */
@Component
public class PropietarioInterceptor implements HandlerInterceptor {

    static final String MENSAJE = "No tienes permiso para acceder a los datos de otro usuario.";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        @SuppressWarnings("unchecked")
        Map<String, String> variables =
                (Map<String, String>) request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        if (variables == null) {
            return true;
        }
        String idEnRuta = idDeUsuarioEnRuta(variables, request.getRequestURI());
        if (idEnRuta == null) {
            return true; // la ruta no trae id de usuario (registro, login, ...)
        }
        if (idEnRuta.equals(String.valueOf(usuarioAutenticado()))) {
            return true;
        }
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType(MediaType.TEXT_PLAIN_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(MENSAJE);
        return false;
    }

    /** {usuarioId} o {usuarioSolicitanteId} en cualquier ruta; {id} solo en /api/usuarios/{id}. */
    static String idDeUsuarioEnRuta(Map<String, String> variables, String uri) {
        if (variables.containsKey("usuarioId")) {
            return variables.get("usuarioId");
        }
        if (variables.containsKey("usuarioSolicitanteId")) {
            return variables.get("usuarioSolicitanteId");
        }
        if (uri != null && uri.startsWith("/api/usuarios/") && variables.containsKey("id")) {
            return variables.get("id");
        }
        return null;
    }

    private static Object usuarioAutenticado() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? null : auth.getPrincipal();
    }
}
