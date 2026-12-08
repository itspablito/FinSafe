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
}