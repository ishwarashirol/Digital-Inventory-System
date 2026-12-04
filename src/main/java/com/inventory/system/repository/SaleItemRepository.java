package com.inventory.system.repository;

import com.inventory.system.model.SaleItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface SaleItemRepository extends JpaRepository<SaleItem, Long> {

    boolean existsByProductId(Long productId);

    @Query("SELECT si FROM SaleItem si JOIN si.sale s WHERE s.saleDate >= :start AND s.saleDate <= :end")
    List<SaleItem> findBySaleDateBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
