package com.inventory.system.controller;

import com.inventory.system.model.Product;
import com.inventory.system.service.CategoryService;
import com.inventory.system.service.ProductService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.math.BigDecimal;
import java.util.List;

@Controller
@RequestMapping("/inventory")
public class InventoryController {

    private final ProductService productService;
    private final CategoryService categoryService;

    public InventoryController(ProductService productService, CategoryService categoryService) {
        this.productService = productService;
        this.categoryService = categoryService;
    }

    @GetMapping
    public String viewInventory(@RequestParam(required = false) String keyword,
                                @RequestParam(required = false) Long categoryId,
                                @RequestParam(defaultValue = "ALL") String stockFilter,
                                Model model) {
        List<Product> products = productService.searchProducts(keyword, categoryId, stockFilter);

        long totalUnits = 0;
        BigDecimal totalStockValue = BigDecimal.ZERO;
        for (Product product : products) {
            totalUnits += product.getAvailableQuantity();
            totalStockValue = totalStockValue.add(
                    product.getPurchasePrice().multiply(BigDecimal.valueOf(product.getAvailableQuantity())));
        }

        model.addAttribute("products", products);
        model.addAttribute("categories", categoryService.findAll());
        model.addAttribute("keyword", keyword != null ? keyword : "");
        model.addAttribute("selectedCategoryId", categoryId);
        model.addAttribute("stockFilter", stockFilter);
        model.addAttribute("totalUnits", totalUnits);
        model.addAttribute("totalStockValue", totalStockValue);
        model.addAttribute("pageTitle", "Inventory Management");
        return "inventory";
    }

    @PostMapping("/adjust/{id}")
    public String adjustStock(@PathVariable Long id,
                              @RequestParam int delta,
                              RedirectAttributes redirectAttributes) {
        try {
            Product updated = productService.adjustStock(id, delta);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Updated stock for '" + updated.getName() + "' to " + updated.getAvailableQuantity() + " units.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/inventory";
    }

    @PostMapping("/update/{id}")
    public String updateInventoryItem(@PathVariable Long id,
                                      @RequestParam Integer availableQuantity,
                                      @RequestParam Integer minimumStockLevel,
                                      @RequestParam BigDecimal purchasePrice,
                                      @RequestParam BigDecimal sellingPrice,
                                      RedirectAttributes redirectAttributes) {
        try {
            Product updated = productService.updateInventoryDetails(
                    id, availableQuantity, minimumStockLevel, purchasePrice, sellingPrice);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Inventory updated for '" + updated.getName() + "'.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/inventory";
    }
}
