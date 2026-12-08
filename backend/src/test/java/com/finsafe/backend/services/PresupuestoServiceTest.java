package com.finsafe.backend.services;

import com.finsafe.backend.dtos.PresupuestoDTO;
import com.finsafe.backend.dtos.PresupuestoRespuestaDTO;
import com.finsafe.backend.models.Presupuesto;
import com.finsafe.backend.models.Transaccion;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.PresupuestoRepository;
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
class PresupuestoServiceTest {

    @Mock
    private PresupuestoRepository presupuestoRepository;

    @Mock
    private TransaccionRepository transaccionRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private PresupuestoService presupuestoService;

    @Test
    void configurarYObtenerResumen_CalculaSaldoCorrectamente() {
        Usuario u = new Usuario();
        u.setId(1L);

        PresupuestoDTO dto = new PresupuestoDTO();
        dto.setMes(12);
        dto.setAnio(2026);
        dto.setLimite(new BigDecimal("1000"));

        Presupuesto pGuardado = new Presupuesto();
        pGuardado.setLimite(new BigDecimal("1000"));

        Transaccion gasto = new Transaccion();
        gasto.setTipo("GASTO");
        gasto.setValor(new BigDecimal("350"));
        gasto.setFecha(LocalDate.of(2026, 12, 5));

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(presupuestoRepository.findByUsuarioIdAndMesAndAnio(1L, 12, 2026))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(pGuardado));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(gasto));

        PresupuestoRespuestaDTO res = presupuestoService.configurarPresupuesto(1L, dto);

        assertEquals(new BigDecimal("1000"), res.getLimite());
        assertEquals(new BigDecimal("350"), res.getGastoAcumulado());
        assertEquals(new BigDecimal("650"), res.getSaldoDisponible());
    }

    @Test
    void obtenerResumen_SinPresupuesto_LanzaExcepcion() {
        when(presupuestoRepository.findByUsuarioIdAndMesAndAnio(1L, 1, 2026)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> presupuestoService.obtenerResumenPresupuesto(1L, 1, 2026));
    }
}