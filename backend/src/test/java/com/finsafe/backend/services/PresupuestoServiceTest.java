package com.finsafe.backend.services;

import com.finsafe.backend.dtos.PresupuestoDTO;
import com.finsafe.backend.dtos.PresupuestoRespuestaDTO;
import com.finsafe.backend.models.Presupuesto;
import com.finsafe.backend.models.Transaccion;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.GastoCompartidoRepository;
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

    @Mock
    private GastoCompartidoRepository gastoCompartidoRepository;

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
    void obtenerResumen_DescuentaLaParteDeLosGastosDeGrupo() {
        Presupuesto p = new Presupuesto();
        p.setLimite(new BigDecimal("1000"));

        Transaccion gasto = new Transaccion();
        gasto.setTipo("GASTO");
        gasto.setValor(new BigDecimal("300"));
        gasto.setFecha(LocalDate.of(2026, 12, 5));

        Transaccion ingreso = new Transaccion();
        ingreso.setTipo("INGRESO");
        ingreso.setValor(new BigDecimal("5000"));
        ingreso.setFecha(LocalDate.of(2026, 12, 1));

        when(presupuestoRepository.findByUsuarioIdAndMesAndAnio(1L, 12, 2026)).thenReturn(Optional.of(p));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(gasto, ingreso));
        when(gastoCompartidoRepository.sumarParteDelUsuario(
                1L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(new BigDecimal("120"));

        PresupuestoRespuestaDTO res = presupuestoService.obtenerResumenPresupuesto(1L, 12, 2026);

        assertEquals(new BigDecimal("300"), res.getGastoPersonal());
        assertEquals(new BigDecimal("120"), res.getGastoGrupos());
        assertEquals(new BigDecimal("420"), res.getGastoAcumulado());
        // Los ingresos no amplían el presupuesto: es un límite de gasto
        assertEquals(new BigDecimal("580"), res.getSaldoDisponible());
    }

    @Test
    void obtenerResumen_SinPresupuesto_LanzaExcepcion() {
        when(presupuestoRepository.findByUsuarioIdAndMesAndAnio(1L, 1, 2026)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> presupuestoService.obtenerResumenPresupuesto(1L, 1, 2026));
    }

    // ---- FIN-34: casos de error y ramas pendientes ----

    @Test
    void configurarPresupuesto_UsuarioInexistente_LanzaExcepcion() {
        PresupuestoDTO dto = new PresupuestoDTO();
        when(usuarioRepository.findById(9L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> presupuestoService.configurarPresupuesto(9L, dto));
        verify(presupuestoRepository, never()).save(any());
    }

    @Test
    void obtenerResumen_IgnoraGastosDeOtroMesOAnio() {
        Presupuesto p = new Presupuesto();
        p.setLimite(new BigDecimal("500"));

        Transaccion delMes = new Transaccion();
        delMes.setTipo("GASTO");
        delMes.setValor(new BigDecimal("100"));
        delMes.setFecha(LocalDate.of(2026, 12, 10));
        Transaccion otroMes = new Transaccion();
        otroMes.setTipo("GASTO");
        otroMes.setValor(new BigDecimal("70"));
        otroMes.setFecha(LocalDate.of(2026, 11, 30));
        Transaccion otroAnio = new Transaccion();
        otroAnio.setTipo("gasto");
        otroAnio.setValor(new BigDecimal("30"));
        otroAnio.setFecha(LocalDate.of(2025, 12, 10));

        when(presupuestoRepository.findByUsuarioIdAndMesAndAnio(1L, 12, 2026)).thenReturn(Optional.of(p));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(delMes, otroMes, otroAnio));

        PresupuestoRespuestaDTO res = presupuestoService.obtenerResumenPresupuesto(1L, 12, 2026);

        assertEquals(new BigDecimal("100"), res.getGastoPersonal());
        assertEquals(new BigDecimal("400"), res.getSaldoDisponible());
    }
}
