package com.finsafe.backend.services;

import com.finsafe.backend.dtos.ActualizarPerfilDTO;
import com.finsafe.backend.dtos.LoginUsuarioDTO;
import com.finsafe.backend.dtos.RegistroUsuarioDTO;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private UsuarioService usuarioService;

    @Test
    void registrarUsuario_Exitoso() {
        RegistroUsuarioDTO dto = new RegistroUsuarioDTO();
        dto.setNombre("Ana");
        dto.setCorreoElectronico("ana@mail.com");
        dto.setPassword("123456");

        when(usuarioRepository.existsByCorreoElectronico("ana@mail.com")).thenReturn(false);
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(i -> i.getArgument(0));

        Usuario resultado = usuarioService.registrarUsuario(dto);

        assertEquals("Ana", resultado.getNombre());
        assertNotEquals("123456", resultado.getPasswordHash());
    }

    @Test
    void registrarUsuario_CorreoDuplicado_LanzaExcepcion() {
        RegistroUsuarioDTO dto = new RegistroUsuarioDTO();
        dto.setCorreoElectronico("ana@mail.com");

        when(usuarioRepository.existsByCorreoElectronico("ana@mail.com")).thenReturn(true);

        assertThrows(RuntimeException.class, () -> usuarioService.registrarUsuario(dto));
    }

    @Test
    void login_Exitoso() {
        Usuario u = new Usuario();
        u.setCorreoElectronico("ana@mail.com");
        u.setPasswordHash(new BCryptPasswordEncoder().encode("123456"));

        LoginUsuarioDTO dto = new LoginUsuarioDTO();
        dto.setCorreoElectronico("ana@mail.com");
        dto.setPassword("123456");

        when(usuarioRepository.findByCorreoElectronico("ana@mail.com")).thenReturn(Optional.of(u));

        Usuario resultado = usuarioService.login(dto);
        assertEquals("ana@mail.com", resultado.getCorreoElectronico());
    }

    @Test
    void actualizarPerfil_Exitoso() {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setNombre("Ana");
        u.setCorreoElectronico("ana@mail.com");

        ActualizarPerfilDTO dto = new ActualizarPerfilDTO();
        dto.setNombre("Ana Maria");
        dto.setCorreoElectronico("ana@mail.com");

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(i -> i.getArgument(0));

        Usuario actualizado = usuarioService.actualizarPerfil(1L, dto);
        assertEquals("Ana Maria", actualizado.getNombre());
    }

    // ---- FIN-34: casos de error y ramas pendientes ----

    @Test
    void login_CorreoInexistente_LanzaExcepcion() {
        LoginUsuarioDTO dto = new LoginUsuarioDTO();
        dto.setCorreoElectronico("nadie@mail.com");
        dto.setPassword("123456");
        when(usuarioRepository.findByCorreoElectronico("nadie@mail.com")).thenReturn(Optional.empty());

        RuntimeException e = assertThrows(RuntimeException.class, () -> usuarioService.login(dto));
        assertEquals("Correo o contraseña incorrectos", e.getMessage());
    }

    @Test
    void login_ContrasenaIncorrecta_LanzaMismoMensaje() {
        Usuario u = new Usuario();
        u.setCorreoElectronico("ana@mail.com");
        u.setPasswordHash(new BCryptPasswordEncoder().encode("123456"));
        LoginUsuarioDTO dto = new LoginUsuarioDTO();
        dto.setCorreoElectronico("ana@mail.com");
        dto.setPassword("otra-clave");
        when(usuarioRepository.findByCorreoElectronico("ana@mail.com")).thenReturn(Optional.of(u));

        RuntimeException e = assertThrows(RuntimeException.class, () -> usuarioService.login(dto));
        // Mismo mensaje que el correo inexistente: no revela qué cuentas existen
        assertEquals("Correo o contraseña incorrectos", e.getMessage());
    }

    @Test
    void obtenerPerfil_Inexistente_LanzaExcepcion() {
        when(usuarioRepository.findById(9L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> usuarioService.obtenerPerfil(9L));
    }

    private Usuario ana() {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setNombre("Ana");
        u.setCorreoElectronico("ana@mail.com");
        return u;
    }

    @Test
    void actualizarPerfil_CorreoNuevoLibre_LoCambia() {
        ActualizarPerfilDTO dto = new ActualizarPerfilDTO();
        dto.setNombre("Ana");
        dto.setCorreoElectronico("ana.nueva@mail.com");
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(ana()));
        when(usuarioRepository.existsByCorreoElectronico("ana.nueva@mail.com")).thenReturn(false);
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(i -> i.getArgument(0));

        assertEquals("ana.nueva@mail.com", usuarioService.actualizarPerfil(1L, dto).getCorreoElectronico());
    }

    @Test
    void actualizarPerfil_CorreoNuevoOcupado_LanzaExcepcion() {
        ActualizarPerfilDTO dto = new ActualizarPerfilDTO();
        dto.setNombre("Ana");
        dto.setCorreoElectronico("luis@mail.com");
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(ana()));
        when(usuarioRepository.existsByCorreoElectronico("luis@mail.com")).thenReturn(true);

        assertThrows(RuntimeException.class, () -> usuarioService.actualizarPerfil(1L, dto));
        verify(usuarioRepository, never()).save(any());
    }
}
