package com.inventory.system.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Represents a store product with pricing, stock levels, and low-stock alert thresholds.
 */
@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Product ID is required")
    @Size(max = 40, message = "Product ID must not exceed 40 characters")
    @Column(name = "product_code", nullable = false, unique = true, length = 40)
    private String productCode;

    @NotBlank(message = "Product name is required")
    @Size(max = 120, message = "Product name must not exceed 120 characters")
    @Column(nullable = false, length = 120)
    private String name;

    @NotNull(message = "Category is required")
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    @Column(length = 500)
    private String description;

    @NotNull(message = "Purchase price is required")
    @DecimalMin(value = "0.00", message = "Purchase price cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid purchase price format")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal purchasePrice;

    @NotNull(message = "Selling price is required")
    @DecimalMin(value = "0.01", message = "Selling price must be greater than zero")
    @Digits(integer = 10, fraction = 2, message = "Invalid selling price format")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal sellingPrice;

    @NotNull(message = "Available quantity is required")
    @Min(value = 0, message = "Available quantity cannot be negative")
    @Column(nullable = false)
    private Integer availableQuantity = 0;

    @NotNull(message = "Minimum stock level is required")
    @Min(value = 0, message = "Minimum stock level cannot be negative")
    @Column(nullable = false)
    private Integer minimumStockLevel = 5;

    @Column(nullable = false)
    private LocalDate dateAdded = LocalDate.now();

    public Product() {
    }

    public Product(String productCode, String name, Category category, String description,
                   BigDecimal purchasePrice, BigDecimal sellingPrice,
                   Integer availableQuantity, Integer minimumStockLevel) {
        this.productCode = productCode;
        this.name = name;
        this.category = category;
        this.description = description;
        this.purchasePrice = purchasePrice;
        this.sellingPrice = sellingPrice;
        this.availableQuantity = availableQuantity;
        this.minimumStockLevel = minimumStockLevel;
        this.dateAdded = LocalDate.now();
    }

    @Transient
    public boolean isOutOfStock() {
        return availableQuantity != null && availableQuantity <= 0;
    }

    @Transient
    public boolean isLowStock() {
        return availableQuantity != null && minimumStockLevel != null
                && availableQuantity > 0 && availableQuantity <= minimumStockLevel;
    }

    @Transient
    public boolean isAlertNeeded() {
        return availableQuantity != null && minimumStockLevel != null
                && availableQuantity <= minimumStockLevel;
    }

    @Transient
    public String getStockStatus() {
        if (isOutOfStock()) {
            return "OUT_OF_STOCK";
        }
        if (isLowStock()) {
            return "LOW_STOCK";
        }
        return "IN_STOCK";
    }

    @Transient
    public BigDecimal getProfitMargin() {
        if (sellingPrice == null || purchasePrice == null) {
            return BigDecimal.ZERO;
        }
        return sellingPrice.subtract(purchasePrice);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getProductCode() {
        return productCode;
    }

    public void setProductCode(String productCode) {
        this.productCode = productCode;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPurchasePrice() {
        return purchasePrice;
    }

    public void setPurchasePrice(BigDecimal purchasePrice) {
        this.purchasePrice = purchasePrice;
    }

    public BigDecimal getSellingPrice() {
        return sellingPrice;
    }

    public void setSellingPrice(BigDecimal sellingPrice) {
        this.sellingPrice = sellingPrice;
    }

    public Integer getAvailableQuantity() {
        return availableQuantity;
    }

    public void setAvailableQuantity(Integer availableQuantity) {
        this.availableQuantity = availableQuantity;
    }

    public Integer getMinimumStockLevel() {
        return minimumStockLevel;
    }

    public void setMinimumStockLevel(Integer minimumStockLevel) {
        this.minimumStockLevel = minimumStockLevel;
    }

    public LocalDate getDateAdded() {
        return dateAdded;
    }

    public void setDateAdded(LocalDate dateAdded) {
        this.dateAdded = dateAdded;
    }
}
