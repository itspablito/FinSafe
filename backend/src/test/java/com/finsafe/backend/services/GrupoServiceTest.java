package com.finsafe.backend.services;

import com.finsafe.backend.dtos.CrearGrupoDTO;
import com.finsafe.backend.models.Grupo;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.GrupoRepository;
import com.finsafe.backend.repositories.UsuarioRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GrupoServiceTest {

    @Mock
    private GrupoRepository grupoRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private GrupoService grupoService;

    @Test
    void crearGrupo_IncluyeCreadorComoIntegrante() {
        Usuario creador = new Usuario();
        creador.setId(1L);

        CrearGrupoDTO dto = new CrearGrupoDTO();
        dto.setNombre("Viaje");

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(creador));
        when(grupoRepository.save(any(Grupo.class))).thenAnswer(i -> i.getArgument(0));

        Grupo grupo = grupoService.crearGrupo(1L, dto);

        assertEquals("Viaje", grupo.getNombre());
        assertTrue(grupo.getIntegrantes().contains(creador));
    }

    @Test
    void unirseAGrupo_Exitoso() {
        Usuario u2 = new Usuario();
        u2.setId(2L);

        Grupo grupo = new Grupo();
        grupo.setCodigoInvitacion("ABC123");

        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(u2));
        when(grupoRepository.findByCodigoInvitacion("ABC123")).thenReturn(Optional.of(grupo));
        when(grupoRepository.save(any(Grupo.class))).thenAnswer(i -> i.getArgument(0));

        Grupo actualizado = grupoService.unirseAGrupo(2L, "abc123");

        assertTrue(actualizado.getIntegrantes().contains(u2));
    }

    @Test
    void obtenerDetalleGrupo_UsuarioNoPertenece_LanzaExcepcion() {
        Grupo grupo = new Grupo();
        grupo.setId(10L);

        when(grupoRepository.findById(10L)).thenReturn(Optional.of(grupo));

        assertThrows(RuntimeException.class, () -> grupoService.obtenerDetalleGrupo(10L, 99L));
    }

    // ---- FIN-34: casos de error y ramas pendientes ----

    @Test
    void crearGrupo_CreadorInexistente_LanzaExcepcion() {
        when(usuarioRepository.findById(5L)).thenReturn(Optional.empty());
        CrearGrupoDTO dto = new CrearGrupoDTO();
        assertThrows(RuntimeException.class, () -> grupoService.crearGrupo(5L, dto));
        verify(grupoRepository, never()).save(any());
    }

    @Test
    void obtenerGruposPorUsuario_UsuarioExistente_DevuelveSusGrupos() {
        Grupo g = new Grupo();
        when(usuarioRepository.existsById(1L)).thenReturn(true);
        when(grupoRepository.findByIntegrantesId(1L)).thenReturn(List.of(g));

        assertEquals(List.of(g), grupoService.obtenerGruposPorUsuario(1L));
    }

    @Test
    void obtenerGruposPorUsuario_UsuarioInexistente_LanzaExcepcion() {
        when(usuarioRepository.existsById(8L)).thenReturn(false);
        assertThrows(RuntimeException.class, () -> grupoService.obtenerGruposPorUsuario(8L));
        verify(grupoRepository, never()).findByIntegrantesId(any());
    }

    @Test
    void obtenerDetalleGrupo_Integrante_DevuelveGrupo() {
        Usuario u = new Usuario();
        u.setId(1L);
        Grupo grupo = new Grupo();
        grupo.getIntegrantes().add(u);
        when(grupoRepository.findById(10L)).thenReturn(Optional.of(grupo));

        assertSame(grupo, grupoService.obtenerDetalleGrupo(10L, 1L));
    }

    @Test
    void obtenerDetalleGrupo_GrupoInexistente_LanzaExcepcion() {
        when(grupoRepository.findById(11L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> grupoService.obtenerDetalleGrupo(11L, 1L));
    }

    @Test
    void unirseAGrupo_UsuarioInexistente_LanzaExcepcion() {
        when(usuarioRepository.findById(3L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> grupoService.unirseAGrupo(3L, "ABC123"));
    }

    @Test
    void unirseAGrupo_CodigoInvalido_LanzaExcepcion() {
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(new Usuario()));
        when(grupoRepository.findByCodigoInvitacion("NOEXISTE")).thenReturn(Optional.empty());
        RuntimeException e = assertThrows(RuntimeException.class,
                () -> grupoService.unirseAGrupo(2L, "  noexiste "));
        assertEquals("Código de invitación inválido o no existe", e.getMessage());
    }

    @Test
    void unirseAGrupo_YaEsIntegrante_LanzaExcepcion() {
        Usuario u = new Usuario();
        u.setId(2L);
        Grupo grupo = new Grupo();
        grupo.getIntegrantes().add(u);
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(u));
        when(grupoRepository.findByCodigoInvitacion("ABC123")).thenReturn(Optional.of(grupo));

        RuntimeException e = assertThrows(RuntimeException.class, () -> grupoService.unirseAGrupo(2L, "ABC123"));
        assertEquals("El usuario ya pertenece a este grupo", e.getMessage());
        verify(grupoRepository, never()).save(any());
    }
}
