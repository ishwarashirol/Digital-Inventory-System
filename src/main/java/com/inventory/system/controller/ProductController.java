package com.inventory.system.controller;

import com.inventory.system.model.Category;
import com.inventory.system.model.Product;
import com.inventory.system.service.CategoryService;
import com.inventory.system.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/products")
public class ProductController {

    private final ProductService productService;
    private final CategoryService categoryService;

    public ProductController(ProductService productService, CategoryService categoryService) {
        this.productService = productService;
        this.categoryService = categoryService;
    }

    @GetMapping
    public String listProducts(@RequestParam(required = false) String keyword,
                               @RequestParam(required = false) Long categoryId,
                               Model model) {
        model.addAttribute("products", productService.searchProducts(keyword, categoryId, "ALL"));
        model.addAttribute("categories", categoryService.findAll());
        model.addAttribute("keyword", keyword != null ? keyword : "");
        model.addAttribute("selectedCategoryId", categoryId);
        model.addAttribute("suggestedProductCode", productService.suggestNextProductCode());
        if (!model.containsAttribute("newProduct")) {
            Product blank = new Product();
            blank.setProductCode(productService.suggestNextProductCode());
            model.addAttribute("newProduct", blank);
        }
        model.addAttribute("pageTitle", "Products");
        return "products";
    }

    @PostMapping("/save")
    public String saveProduct(@Valid @ModelAttribute("newProduct") Product product,
                              BindingResult bindingResult,
                              @RequestParam(required = false) Long categoryId,
                              RedirectAttributes redirectAttributes) {
        if (categoryId == null) {
            redirectAttributes.addFlashAttribute("errorMessage", "Please select a valid category.");
            return "redirect:/products";
        }
        if (bindingResult.hasErrors()) {
            String msg = bindingResult.getFieldErrors().stream()
                    .map(err -> err.getDefaultMessage())
                    .findFirst()
                    .orElse("Please check all required product fields.");
            redirectAttributes.addFlashAttribute("errorMessage", msg);
            return "redirect:/products";
        }

        try {
            productService.createProduct(product, categoryId);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Product '" + product.getName() + "' added successfully.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/products";
    }

    @PostMapping("/update/{id}")
    public String updateProduct(@PathVariable Long id,
                                @RequestParam String productCode,
                                @RequestParam String name,
                                @RequestParam Long categoryId,
                                @RequestParam(required = false) String description,
                                @RequestParam java.math.BigDecimal purchasePrice,
                                @RequestParam java.math.BigDecimal sellingPrice,
                                @RequestParam Integer availableQuantity,
                                @RequestParam Integer minimumStockLevel,
                                RedirectAttributes redirectAttributes) {
        try {
            if (productCode == null || productCode.isBlank() || name == null || name.isBlank()) {
                throw new IllegalArgumentException("Product ID and Product Name are required.");
            }
            Product updated = new Product();
            updated.setProductCode(productCode);
            updated.setName(name);
            updated.setDescription(description);
            updated.setPurchasePrice(purchasePrice);
            updated.setSellingPrice(sellingPrice);
            updated.setAvailableQuantity(availableQuantity);
            updated.setMinimumStockLevel(minimumStockLevel);

            productService.updateProduct(id, updated, categoryId);
            redirectAttributes.addFlashAttribute("successMessage", "Product '" + name.trim() + "' updated successfully.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/products";
    }

    @PostMapping("/delete/{id}")
    public String deleteProduct(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        try {
            productService.deleteProduct(id);
            redirectAttributes.addFlashAttribute("successMessage", "Product deleted successfully.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/products";
    }

    @PostMapping("/categories/add")
    public String addCategoryQuick(@RequestParam String name,
                                   @RequestParam(required = false) String description,
                                   RedirectAttributes redirectAttributes) {
        try {
            if (name == null || name.isBlank()) {
                throw new IllegalArgumentException("Category name cannot be empty.");
            }
            categoryService.createCategory(new Category(name, description));
            redirectAttributes.addFlashAttribute("successMessage", "Category '" + name.trim() + "' added.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/products";
    }
}
