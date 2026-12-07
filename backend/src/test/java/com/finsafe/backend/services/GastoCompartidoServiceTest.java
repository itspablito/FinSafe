package com.finsafe.backend.services;

import com.finsafe.backend.dtos.BalanceGrupoDTO;
import com.finsafe.backend.dtos.CrearGastoCompartidoDTO;
import com.finsafe.backend.enums.TipoDistribucion;
import com.finsafe.backend.models.DetalleGastoCompartido;
import com.finsafe.backend.models.GastoCompartido;
import com.finsafe.backend.models.Grupo;
import com.finsafe.backend.models.Usuario;
import com.finsafe.backend.repositories.GastoCompartidoRepository;
import com.finsafe.backend.repositories.GrupoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GastoCompartidoServiceTest {

    @Mock
    private GastoCompartidoRepository gastoCompartidoRepository;

    @Mock
    private GrupoRepository grupoRepository;

    @InjectMocks
    private GastoCompartidoService gastoCompartidoService;

    @Test
    void registrarGastoCompartido_PartesIguales() {
        Usuario u1 = new Usuario(); u1.setId(1L); u1.setNombre("Ana");
        Usuario u2 = new Usuario(); u2.setId(2L); u2.setNombre("Luis");

        Grupo grupo = new Grupo();
        grupo.setId(1L);
        grupo.setIntegrantes(Set.of(u1, u2));

        CrearGastoCompartidoDTO dto = new CrearGastoCompartidoDTO();
        dto.setDescripcion("Cena");
        dto.setMontoTotal(new BigDecimal("100.00"));
        dto.setFecha(LocalDate.now());
        dto.setPagadorId(1L);
        dto.setTipoDistribucion(TipoDistribucion.PARTES_IGUALES);

        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupo));
        when(gastoCompartidoRepository.save(any(GastoCompartido.class))).thenAnswer(i -> i.getArgument(0));

        GastoCompartido resultado = gastoCompartidoService.registrarGastoCompartido(1L, 1L, dto);

        assertEquals(2, resultado.getDistribucion().size());
        assertEquals(new BigDecimal("50.00"), resultado.getDistribucion().get(0).getMontoAsignado());
    }

    @Test
    void calcularBalancesGrupo_SimplificaDeuda() {
        Usuario u1 = new Usuario(); u1.setId(1L); u1.setNombre("Ana");
        Usuario u2 = new Usuario(); u2.setId(2L); u2.setNombre("Luis");

        Grupo grupo = new Grupo();
        grupo.setId(1L);
        grupo.setNombre("Casa");
        grupo.setIntegrantes(Set.of(u1, u2));

        GastoCompartido gasto = new GastoCompartido();
        gasto.setMontoTotal(new BigDecimal("100.00"));
        gasto.setPagador(u1);

        DetalleGastoCompartido d1 = new DetalleGastoCompartido(); d1.setUsuario(u1); d1.setMontoAsignado(new BigDecimal("50.00"));
        DetalleGastoCompartido d2 = new DetalleGastoCompartido(); d2.setUsuario(u2); d2.setMontoAsignado(new BigDecimal("50.00"));
        gasto.setDistribucion(List.of(d1, d2));

        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupo));
        when(gastoCompartidoRepository.findByGrupoIdOrderByFechaDesc(1L)).thenReturn(List.of(gasto));

        BalanceGrupoDTO balance = gastoCompartidoService.calcularBalancesGrupo(1L, 1L);

        assertEquals(1, balance.getLiquidacionSugerida().size());
        assertEquals(new BigDecimal("50.00"), balance.getLiquidacionSugerida().get(0).getMonto());
    }
}