package com.inventory.system.repository;

import com.inventory.system.model.PaymentMethod;
import com.inventory.system.model.Sale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SaleRepository extends JpaRepository<Sale, Long> {

    Optional<Sale> findByInvoiceNumberIgnoreCase(String invoiceNumber);

    boolean existsByInvoiceNumberIgnoreCase(String invoiceNumber);

    boolean existsByCustomerId(Long customerId);

    List<Sale> findByCustomerIdOrderBySaleDateDesc(Long customerId);

    List<Sale> findTop8ByOrderBySaleDateDesc();

    List<Sale> findBySaleDateBetweenOrderBySaleDateAsc(LocalDateTime start, LocalDateTime end);

    @Query("SELECT s FROM Sale s WHERE " +
           "(:invoiceKeyword IS NULL OR :invoiceKeyword = '' OR LOWER(s.invoiceNumber) LIKE LOWER(CONCAT('%', :invoiceKeyword, '%')) " +
           "OR LOWER(s.customerName) LIKE LOWER(CONCAT('%', :invoiceKeyword, '%'))) " +
           "AND (:startDate IS NULL OR s.saleDate >= :startDate) " +
           "AND (:endDate IS NULL OR s.saleDate <= :endDate) " +
           "AND (:paymentMethod IS NULL OR s.paymentMethod = :paymentMethod) " +
           "ORDER BY s.saleDate DESC")
    List<Sale> searchSales(@Param("invoiceKeyword") String invoiceKeyword,
                           @Param("startDate") LocalDateTime startDate,
                           @Param("endDate") LocalDateTime endDate,
                           @Param("paymentMethod") PaymentMethod paymentMethod);

    @Query("SELECT COALESCE(SUM(s.totalAmount), 0) FROM Sale s")
    BigDecimal sumTotalRevenue();

    @Query("SELECT COALESCE(SUM(s.totalAmount), 0) FROM Sale s WHERE s.saleDate >= :start AND s.saleDate <= :end")
    BigDecimal sumRevenueBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(s) FROM Sale s WHERE s.saleDate >= :start AND s.saleDate <= :end")
    long countSalesBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
