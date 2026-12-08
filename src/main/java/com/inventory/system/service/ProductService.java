package com.inventory.system.service;

import com.inventory.system.model.Category;
import com.inventory.system.model.Product;
import com.inventory.system.repository.ProductRepository;
import com.inventory.system.repository.SaleItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final SaleItemRepository saleItemRepository;

    public ProductService(ProductRepository productRepository,
                          CategoryService categoryService,
                          SaleItemRepository saleItemRepository) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
        this.saleItemRepository = saleItemRepository;
    }

    public List<Product> findAll() {
        return productRepository.findAllByOrderByNameAsc();
    }

    public List<Product> searchProducts(String keyword, Long categoryId, String stockFilter) {
        String cleanKeyword = keyword != null ? keyword.trim() : "";
        List<Product> results = productRepository.searchProducts(cleanKeyword, categoryId);

        if (stockFilter == null || stockFilter.isBlank() || "ALL".equalsIgnoreCase(stockFilter)) {
            return results;
        }

        return results.stream().filter(p -> switch (stockFilter.toUpperCase()) {
            case "OUT_OF_STOCK" -> p.isOutOfStock();
            case "LOW_STOCK" -> p.isLowStock();
            case "ALERT" -> p.isAlertNeeded();
            case "IN_STOCK" -> !p.isAlertNeeded();
            default -> true;
        }).collect(Collectors.toList());
    }

    public Product findById(Long id) {
        Long nonNullId = Objects.requireNonNull(id, "Product ID is required");
        return productRepository.findById(nonNullId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found with ID: " + id));
    }

    public List<Product> findLowAndOutOfStockProducts() {
        return productRepository.findLowAndOutOfStockProducts();
    }

    public long countLowAndOutOfStockProducts() {
        return productRepository.countLowAndOutOfStockProducts();
    }

    public String suggestNextProductCode() {
        long next = productRepository.count() + 1001;
        String candidate = "PRD-" + next;
        while (productRepository.existsByProductCodeIgnoreCase(candidate)) {
            next++;
            candidate = "PRD-" + next;
        }
        return candidate;
    }

    @Transactional
    public Product createProduct(Product product, Long categoryId) {
        String code = product.getProductCode().trim().toUpperCase();
        if (productRepository.existsByProductCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Duplicate Product ID: '" + code + "' already exists. Please use a unique Product ID.");
        }
        validatePricesAndQuantities(product.getPurchasePrice(), product.getSellingPrice(),
                product.getAvailableQuantity(), product.getMinimumStockLevel());

        Category category = categoryService.findById(categoryId);
        product.setProductCode(code);
        product.setName(product.getName().trim());
        product.setCategory(category);
        product.setDescription(product.getDescription() != null ? product.getDescription().trim() : "");
        if (product.getDateAdded() == null) {
            product.setDateAdded(LocalDate.now());
        }
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Long id, Product updated, Long categoryId) {
        Product existing = findById(id);
        String code = updated.getProductCode().trim().toUpperCase();

        productRepository.findByProductCodeIgnoreCase(code).ifPresent(found -> {
            if (!found.getId().equals(id)) {
                throw new IllegalArgumentException("Duplicate Product ID: '" + code + "' belongs to another product.");
            }
        });

        validatePricesAndQuantities(updated.getPurchasePrice(), updated.getSellingPrice(),
                updated.getAvailableQuantity(), updated.getMinimumStockLevel());

        Category category = categoryService.findById(categoryId);
        existing.setProductCode(code);
        existing.setName(updated.getName().trim());
        existing.setCategory(category);
        existing.setDescription(updated.getDescription() != null ? updated.getDescription().trim() : "");
        existing.setPurchasePrice(updated.getPurchasePrice());
        existing.setSellingPrice(updated.getSellingPrice());
        existing.setAvailableQuantity(updated.getAvailableQuantity());
        existing.setMinimumStockLevel(updated.getMinimumStockLevel());

        return productRepository.save(existing);
    }

    @Transactional
    public Product updateInventoryDetails(Long id, Integer newQuantity, Integer minimumStockLevel,
                                          BigDecimal purchasePrice, BigDecimal sellingPrice) {
        Product product = findById(id);
        validatePricesAndQuantities(purchasePrice, sellingPrice, newQuantity, minimumStockLevel);
        product.setAvailableQuantity(newQuantity);
        product.setMinimumStockLevel(minimumStockLevel);
        product.setPurchasePrice(purchasePrice);
        product.setSellingPrice(sellingPrice);
        return productRepository.save(product);
    }

    @Transactional
    public Product adjustStock(Long id, int delta) {
        Product product = productRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found with ID: " + id));
        int updatedQty = product.getAvailableQuantity() + delta;
        if (updatedQty < 0) {
            throw new IllegalArgumentException("Cannot reduce stock below zero. Available stock for '"
                    + product.getName() + "' is " + product.getAvailableQuantity() + ".");
        }
        product.setAvailableQuantity(updatedQty);
        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product existing = findById(id);
        if (saleItemRepository.existsByProductId(id)) {
            throw new IllegalStateException("Cannot delete '" + existing.getName()
                    + "' because it appears in completed sales invoices. Adjust its stock to 0 instead.");
        }
        productRepository.delete(Objects.requireNonNull(existing));
    }

    private void validatePricesAndQuantities(BigDecimal purchasePrice, BigDecimal sellingPrice,
                                             Integer availableQuantity, Integer minimumStockLevel) {
        if (purchasePrice == null || purchasePrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Purchase price cannot be negative.");
        }
        if (sellingPrice == null || sellingPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Selling price must be greater than 0.");
        }
        if (availableQuantity == null || availableQuantity < 0) {
            throw new IllegalArgumentException("Available quantity cannot be negative.");
        }
        if (minimumStockLevel == null || minimumStockLevel < 0) {
            throw new IllegalArgumentException("Minimum stock level cannot be negative.");
        }
    }
}
