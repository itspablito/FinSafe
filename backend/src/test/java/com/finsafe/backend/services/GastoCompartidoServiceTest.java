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
import com.finsafe.backend.dtos.DetalleDistribucionDTO;
import com.finsafe.backend.dtos.SaldoParticipanteDTO;
import com.finsafe.backend.dtos.DeudaSimplificadaDTO;
import java.util.LinkedHashSet;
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
import static org.mockito.Mockito.*;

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

    // ---- FIN-34: casos de error y ramas pendientes ----

    private static Usuario usuario(long id, String nombre) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setNombre(nombre);
        return u;
    }

    private static Grupo grupoCon(Usuario... integrantes) {
        Grupo g = new Grupo();
        g.setId(1L);
        g.setNombre("Casa");
        g.setIntegrantes(new LinkedHashSet<>(List.of(integrantes)));
        return g;
    }

    private static DetalleDistribucionDTO parte(long usuarioId, String monto) {
        DetalleDistribucionDTO d = new DetalleDistribucionDTO();
        d.setUsuarioId(usuarioId);
        d.setMonto(new BigDecimal(monto));
        return d;
    }

    private static CrearGastoCompartidoDTO gastoExacto(long pagadorId, String total, List<DetalleDistribucionDTO> detalles) {
        CrearGastoCompartidoDTO dto = new CrearGastoCompartidoDTO();
        dto.setDescripcion("Mercado");
        dto.setMontoTotal(new BigDecimal(total));
        dto.setFecha(LocalDate.of(2026, 12, 1));
        dto.setPagadorId(pagadorId);
        dto.setTipoDistribucion(TipoDistribucion.MONTOS_EXACTOS);
        dto.setDetalles(detalles);
        return dto;
    }

    private static GastoCompartido gastoPagadoPor(Usuario pagador, String total, Usuario consumidor) {
        GastoCompartido g = new GastoCompartido();
        g.setMontoTotal(new BigDecimal(total));
        g.setPagador(pagador);
        DetalleGastoCompartido d = new DetalleGastoCompartido();
        d.setUsuario(consumidor);
        d.setMontoAsignado(new BigDecimal(total));
        g.setDistribucion(List.of(d));
        return g;
    }

    @Test
    void registrarGastoCompartido_GrupoInexistente_LanzaExcepcion() {
        when(grupoRepository.findById(9L)).thenReturn(Optional.empty());
        CrearGastoCompartidoDTO dto = gastoExacto(1L, "10", List.of());
        RuntimeException e = assertThrows(RuntimeException.class,
                () -> gastoCompartidoService.registrarGastoCompartido(9L, 1L, dto));
        assertEquals("Grupo no encontrado", e.getMessage());
    }

    @Test
    void registrarGastoCompartido_SolicitanteAjeno_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        CrearGastoCompartidoDTO dto = gastoExacto(1L, "10", List.of());
        RuntimeException e = assertThrows(RuntimeException.class,
                () -> gastoCompartidoService.registrarGastoCompartido(1L, 99L, dto));
        assertTrue(e.getMessage().startsWith("Acceso denegado"));
    }

    @Test
    void registrarGastoCompartido_PagadorAjeno_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        CrearGastoCompartidoDTO dto = gastoExacto(77L, "10", List.of());
        RuntimeException e = assertThrows(RuntimeException.class,
                () -> gastoCompartidoService.registrarGastoCompartido(1L, 1L, dto));
        assertEquals("El usuario pagador no pertenece a este grupo", e.getMessage());
        verify(gastoCompartidoRepository, never()).save(any());
    }

    @Test
    void registrarGastoCompartido_PartesIguales_ResiduoAlPrimero() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(
                grupoCon(usuario(1, "Ana"), usuario(2, "Luis"), usuario(3, "Eva"))));
        when(gastoCompartidoRepository.save(any(GastoCompartido.class))).thenAnswer(i -> i.getArgument(0));
        CrearGastoCompartidoDTO dto = gastoExacto(1L, "100.00", null);
        dto.setTipoDistribucion(TipoDistribucion.PARTES_IGUALES);
        dto.setEsPago(true);

        GastoCompartido g = gastoCompartidoService.registrarGastoCompartido(1L, 1L, dto);

        assertTrue(g.isEsPago());
        assertEquals(new BigDecimal("33.34"), g.getDistribucion().get(0).getMontoAsignado());
        assertEquals(new BigDecimal("33.33"), g.getDistribucion().get(1).getMontoAsignado());
        assertEquals(new BigDecimal("33.33"), g.getDistribucion().get(2).getMontoAsignado());
    }

    @Test
    void registrarGastoCompartido_MontosExactos_Exitoso() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"), usuario(2, "Luis"))));
        when(gastoCompartidoRepository.save(any(GastoCompartido.class))).thenAnswer(i -> i.getArgument(0));
        CrearGastoCompartidoDTO dto = gastoExacto(2L, "90", List.of(parte(1, "60"), parte(2, "30")));

        GastoCompartido g = gastoCompartidoService.registrarGastoCompartido(1L, 1L, dto);

        assertFalse(g.isEsPago());
        assertEquals(2L, g.getPagador().getId());
        assertEquals(2, g.getDistribucion().size());
        assertEquals(new BigDecimal("60"), g.getDistribucion().get(0).getMontoAsignado());
    }

    @Test
    void registrarGastoCompartido_MontosExactosSinDetalle_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        CrearGastoCompartidoDTO sinLista = gastoExacto(1L, "10", null);
        CrearGastoCompartidoDTO listaVacia = gastoExacto(1L, "10", List.of());
        assertThrows(RuntimeException.class, () -> gastoCompartidoService.registrarGastoCompartido(1L, 1L, sinLista));
        assertThrows(RuntimeException.class, () -> gastoCompartidoService.registrarGastoCompartido(1L, 1L, listaVacia));
    }

    @Test
    void registrarGastoCompartido_MontosExactosConAjeno_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        CrearGastoCompartidoDTO dto = gastoExacto(1L, "10", List.of(parte(1, "5"), parte(55, "5")));
        RuntimeException e = assertThrows(RuntimeException.class,
                () -> gastoCompartidoService.registrarGastoCompartido(1L, 1L, dto));
        assertEquals("El usuario con ID 55 no pertenece al grupo", e.getMessage());
    }

    @Test
    void registrarGastoCompartido_MontosExactosQueNoSuman_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"), usuario(2, "Luis"))));
        CrearGastoCompartidoDTO dto = gastoExacto(1L, "100", List.of(parte(1, "40"), parte(2, "40")));
        RuntimeException e = assertThrows(RuntimeException.class,
                () -> gastoCompartidoService.registrarGastoCompartido(1L, 1L, dto));
        assertTrue(e.getMessage().contains("no coincide con el monto total"));
        verify(gastoCompartidoRepository, never()).save(any());
    }

    @Test
    void obtenerHistorialGrupo_Integrante_DevuelveGastos() {
        GastoCompartido gasto = new GastoCompartido();
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        when(gastoCompartidoRepository.findByGrupoIdOrderByFechaDesc(1L)).thenReturn(List.of(gasto));

        assertEquals(List.of(gasto), gastoCompartidoService.obtenerHistorialGrupo(1L, 1L));
    }

    @Test
    void obtenerHistorialGrupo_GrupoInexistenteOAjeno_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        when(grupoRepository.findById(2L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> gastoCompartidoService.obtenerHistorialGrupo(1L, 99L));
        assertThrows(RuntimeException.class, () -> gastoCompartidoService.obtenerHistorialGrupo(2L, 1L));
        verify(gastoCompartidoRepository, never()).findByGrupoIdOrderByFechaDesc(any());
    }

    @Test
    void calcularBalancesGrupo_GrupoInexistenteOAjeno_LanzaExcepcion() {
        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(usuario(1, "Ana"))));
        when(grupoRepository.findById(2L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> gastoCompartidoService.calcularBalancesGrupo(1L, 99L));
        assertThrows(RuntimeException.class, () -> gastoCompartidoService.calcularBalancesGrupo(2L, 1L));
    }

    @Test
    void calcularBalancesGrupo_UnDeudorConVariosAcreedoresYUnoEnCero() {
        Usuario ana = usuario(1, "Ana");
        Usuario luis = usuario(2, "Luis");
        Usuario eva = usuario(3, "Eva");
        Usuario teo = usuario(4, "Teo"); // no paga ni consume: queda en cero

        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(ana, luis, eva, teo)));
        when(gastoCompartidoRepository.findByGrupoIdOrderByFechaDesc(1L)).thenReturn(List.of(
                gastoPagadoPor(ana, "60", eva),
                gastoPagadoPor(luis, "60", eva)));

        BalanceGrupoDTO balance = gastoCompartidoService.calcularBalancesGrupo(1L, 1L);

        assertEquals(new BigDecimal("120"), balance.getGastoTotalGrupo());
        SaldoParticipanteDTO saldoTeo = balance.getSaldosIndividuales().stream()
                .filter(s -> s.getUsuarioId().equals(4L)).findFirst().orElseThrow();
        assertEquals(0, saldoTeo.getBalanceNeto().signum());

        List<DeudaSimplificadaDTO> pagos = balance.getLiquidacionSugerida();
        assertEquals(2, pagos.size());
        assertTrue(pagos.stream().allMatch(p -> p.getDeudorId().equals(3L)));
        assertEquals(new BigDecimal("60"), pagos.get(0).getMonto());
        assertEquals(new BigDecimal("60"), pagos.get(1).getMonto());
    }

    @Test
    void calcularBalancesGrupo_UnAcreedorConVariosDeudores() {
        Usuario ana = usuario(1, "Ana");
        Usuario luis = usuario(2, "Luis");
        Usuario eva = usuario(3, "Eva");

        when(grupoRepository.findById(1L)).thenReturn(Optional.of(grupoCon(ana, luis, eva)));
        when(gastoCompartidoRepository.findByGrupoIdOrderByFechaDesc(1L)).thenReturn(List.of(
                gastoPagadoPor(ana, "30", luis),
                gastoPagadoPor(ana, "50", eva)));

        BalanceGrupoDTO balance = gastoCompartidoService.calcularBalancesGrupo(1L, 2L);

        List<DeudaSimplificadaDTO> pagos = balance.getLiquidacionSugerida();
        assertEquals(2, pagos.size());
        assertTrue(pagos.stream().allMatch(p -> p.getAcreedorId().equals(1L)));
        assertEquals(new BigDecimal("80"),
                pagos.stream().map(DeudaSimplificadaDTO::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add));
    }
}
