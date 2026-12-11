package com.finsafe.backend.services;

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
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExportacionServiceTest {

    @Mock
    private TransaccionRepository transaccionRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private ExportacionService exportacionService;

    @Test
    void generarCsvYPdf_RetornanBytesValidos() {
        Usuario u = new Usuario();
        u.setId(1L);
        u.setNombre("Ana");
        u.setCorreoElectronico("ana@mail.com");

        Transaccion t = new Transaccion();
        t.setId(10L);
        t.setFecha(LocalDate.of(2026, 12, 1));
        t.setTipo("INGRESO");
        t.setCategoria(CategoriaFinanciera.SUELDO);
        t.setDescripcion("Pago mes");
        t.setValor(new BigDecimal("1500"));

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(t));

        byte[] csvBytes = exportacionService.generarCsvUsuario(1L);
        String csvTexto = new String(csvBytes, StandardCharsets.UTF_8);
        assertTrue(csvTexto.contains("Pago mes"));

        byte[] pdfBytes = exportacionService.generarPdfUsuario(1L);
        assertTrue(pdfBytes.length > 100);
    }

    // ---- FIN-34: casos de error y ramas pendientes ----

    @Test
    void generarCsvYPdf_UsuarioInexistente_LanzaExcepcion() {
        when(usuarioRepository.findById(9L)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> exportacionService.generarCsvUsuario(9L));
        assertThrows(RuntimeException.class, () -> exportacionService.generarPdfUsuario(9L));
    }

    @Test
    void generarCsv_LimpiaComasSaltosYDescripcionVacia() {
        Usuario u = new Usuario();
        u.setId(1L);
        Transaccion conComas = new Transaccion();
        conComas.setTipo("GASTO");
        conComas.setDescripcion("Pan, leche\ny huevos");
        conComas.setValor(new BigDecimal("20"));
        Transaccion sinDescripcion = new Transaccion();
        sinDescripcion.setTipo("GASTO");
        sinDescripcion.setValor(new BigDecimal("5"));

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(conComas, sinDescripcion));

        String csv = new String(exportacionService.generarCsvUsuario(1L), StandardCharsets.UTF_8);
        String[] lineas = csv.split("\n");
        assertEquals(3, lineas.length);
        assertTrue(lineas[1].contains("Pan  leche y huevos"));
        assertTrue(lineas[2].endsWith(",,5"));
    }

    @Test
    void generarPdf_ConGastosYDescripcionVacia() {
        Usuario u = new Usuario();
        u.setId(1L);
        Transaccion gasto = new Transaccion();
        gasto.setTipo("GASTO");
        gasto.setCategoria(CategoriaFinanciera.ALIMENTACION);
        gasto.setValor(new BigDecimal("40"));

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(gasto));

        byte[] pdf = exportacionService.generarPdfUsuario(1L);
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
    }

    @Test
    void generarPdf_ErrorInterno_SeEnvuelveConMensaje() {
        Usuario u = new Usuario();
        u.setId(1L);
        Transaccion sinValor = new Transaccion(); // valor nulo: falla al sumar totales
        sinValor.setTipo("GASTO");

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(u));
        when(transaccionRepository.findByUsuarioId(1L)).thenReturn(List.of(sinValor));

        RuntimeException e = assertThrows(RuntimeException.class, () -> exportacionService.generarPdfUsuario(1L));
        assertTrue(e.getMessage().startsWith("Error al generar el reporte PDF"));
    }
}
