package com.finsafe.backend.services;

import com.finsafe.backend.dtos.TransaccionDTO;
import com.finsafe.backend.enums.CategoriaFinanciera;
import com.finsafe.backend.models.Transaccion;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.TransaccionRepository;
import com.finsafe.backend.repositories.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransaccionServiceTest {

    @Mock
    private TransaccionRepository transaccionRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private TransaccionService transaccionService;

    @Test
    void registrarTransaccion_Exitoso() {
        Usuario u = new Usuario();
        u.setId(1L);

        TransaccionDTO dto = new TransaccionDTO();
        dto.setValor(new BigDecimal("50000"));
        dto.setDescripcion("Almuerzo");
        dto.setFecha(LocalDate.now());
        dto.setTipo("GASTO");
        dto.setCategoria(CategoriaFinanciera.ALIMENTACION);

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.save(any(Transaccion.class))).thenAnswer(i -> i.getArgument(0));

        Transaccion guardada = transaccionService.registrarTransaccion(1L, dto);

        assertEquals(new BigDecimal("50000"), guardada.getValor());
        assertEquals("Almuerzo", guardada.getDescripcion());
    }

    @Test
    void registrarTransaccion_UsuarioNoExiste_LanzaExcepcion() {
        when(usuarioRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> transaccionService.registrarTransaccion(99L, new TransaccionDTO()));
    }

    @Test
    void obtenerTransaccionesPorUsuario_RetornaLista() {
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(new Transaccion(), new Transaccion()));
        assertEquals(2, transaccionService.obtenerTransaccionesPorUsuario(1L).size());
    }
}