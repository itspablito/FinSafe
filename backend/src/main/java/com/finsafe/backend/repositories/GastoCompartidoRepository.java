package com.finsafe.backend.repositories;

import com.finsafe.backend.models.GastoCompartido;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface GastoCompartidoRepository extends JpaRepository<GastoCompartido, Long> {
    List<GastoCompartido> findByGrupoIdOrderByFechaDesc(Long grupoId);

    // Lo que le corresponde pagar al usuario de los gastos de sus grupos en un periodo (sin contar pagos)
    @Query("SELECT COALESCE(SUM(d.montoAsignado), 0) FROM DetalleGastoCompartido d " +
           "WHERE d.usuario.id = :usuarioId AND d.gastoCompartido.esPago = false " +
           "AND d.gastoCompartido.fecha BETWEEN :desde AND :hasta")
    BigDecimal sumarParteDelUsuario(@Param("usuarioId") Long usuarioId,
                                    @Param("desde") LocalDate desde,
                                    @Param("hasta") LocalDate hasta);
}