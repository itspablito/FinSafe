package com.finsafe.backend.services;

import com.finsafe.backend.dtos.DashboardResumenDTO;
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
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private TransaccionRepository transaccionRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void obtenerResumenUsuario_CalculaTotalesYPorcentajes() {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setNombre("Carlos");

        Transaccion ingreso = new Transaccion();
        ingreso.setTipo("INGRESO");
        ingreso.setValor(new BigDecimal("2000"));

        Transaccion gasto1 = new Transaccion();
        gasto1.setTipo("GASTO");
        gasto1.setCategoria(CategoriaFinanciera.ALIMENTACION);
        gasto1.setValor(new BigDecimal("300"));

        Transaccion gasto2 = new Transaccion();
        gasto2.setTipo("GASTO");
        gasto2.setCategoria(CategoriaFinanciera.TRANSPORTE);
        gasto2.setValor(new BigDecimal("100"));

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(ingreso, gasto1, gasto2));

        DashboardResumenDTO resumen = dashboardService.obtenerResumenUsuario(1L);

        assertEquals(new BigDecimal("2000"), resumen.getTotalIngresos());
        assertEquals(new BigDecimal("400"), resumen.getTotalGastos());
        assertEquals(new BigDecimal("1600"), resumen.getBalanceGeneral());
        assertEquals(2, resumen.getDistribucionGastosPorCategoria().size());
        assertEquals(75.0, resumen.getDistribucionGastosPorCategoria().get(0).getPorcentaje());
    }

    // ---- FIN-34: casos de error y ramas pendientes ----

    @Test
    void obtenerResumenUsuario_UsuarioInexistente_LanzaExcepcion() {
        when(usuarioRepository.findById(9L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> dashboardService.obtenerResumenUsuario(9L));
    }

    @Test
    void obtenerResumenUsuario_GastosEnCero_PorcentajeCero() {
        Usuario u = new Usuario();
        u.setId(1L);
        Transaccion gratis = new Transaccion();
        gratis.setTipo("GASTO");
        gratis.setCategoria(CategoriaFinanciera.OTROS_GASTOS);
        gratis.setValor(BigDecimal.ZERO);

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(gratis));

        DashboardResumenDTO resumen = dashboardService.obtenerResumenUsuario(1L);

        assertEquals(1, resumen.getDistribucionGastosPorCategoria().size());
        assertEquals(0.0, resumen.getDistribucionGastosPorCategoria().get(0).getPorcentaje());
    }
}
