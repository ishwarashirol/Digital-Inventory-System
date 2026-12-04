package com.inventory.system.repository;

import com.inventory.system.model.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findByProductCodeIgnoreCase(String productCode);

    boolean existsByProductCodeIgnoreCase(String productCode);

    boolean existsByCategoryId(Long categoryId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT p FROM Product p WHERE " +
           "(:keyword IS NULL OR :keyword = '' OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "OR LOWER(p.productCode) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
           "ORDER BY p.id DESC")
    List<Product> searchProducts(@Param("keyword") String keyword, @Param("categoryId") Long categoryId);

    @Query("SELECT p FROM Product p WHERE p.availableQuantity <= p.minimumStockLevel ORDER BY p.availableQuantity ASC, p.name ASC")
    List<Product> findLowAndOutOfStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.availableQuantity <= p.minimumStockLevel")
    long countLowAndOutOfStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.availableQuantity = 0")
    long countOutOfStockProducts();

    @Query("SELECT COALESCE(SUM(p.availableQuantity), 0) FROM Product p")
    long sumTotalStockQuantity();

    List<Product> findAllByOrderByNameAsc();
}
