package com.inventory.system.service;

import com.inventory.system.model.Category;
import com.inventory.system.repository.CategoryRepository;
import com.inventory.system.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    public List<Category> findAll() {
        return categoryRepository.findAllByOrderByNameAsc();
    }

    public Category findById(Long id) {
        Long nonNullId = Objects.requireNonNull(id, "Category ID is required");
        return categoryRepository.findById(nonNullId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with ID: " + id));
    }

    @Transactional
    public Category createCategory(Category category) {
        String cleanName = category.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new IllegalArgumentException("A category named '" + cleanName + "' already exists.");
        }
        category.setName(cleanName);
        if (category.getDescription() != null) {
            category.setDescription(category.getDescription().trim());
        }
        return categoryRepository.save(category);
    }

    @Transactional
    public Category updateCategory(Long id, Category updated) {
        Category existing = findById(id);
        String cleanName = updated.getName().trim();
        categoryRepository.findByNameIgnoreCase(cleanName).ifPresent(found -> {
            if (!found.getId().equals(id)) {
                throw new IllegalArgumentException("Another category named '" + cleanName + "' already exists.");
            }
        });
        existing.setName(cleanName);
        existing.setDescription(updated.getDescription() != null ? updated.getDescription().trim() : "");
        return categoryRepository.save(existing);
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category existing = findById(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new IllegalStateException("Cannot delete category '" + existing.getName() + "' because products are assigned to it.");
        }
        categoryRepository.delete(Objects.requireNonNull(existing));
    }
}
