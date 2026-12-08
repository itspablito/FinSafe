package com.finsafe.backend.services;

import com.finsafe.backend.dtos.CrearGrupoDTO;
import com.finsafe.backend.models.Grupo;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.GrupoRepository;
import com.finsafe.backend.repositories.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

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
}