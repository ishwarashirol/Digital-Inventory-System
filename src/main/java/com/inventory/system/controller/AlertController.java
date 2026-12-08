package com.inventory.system.controller;

import com.inventory.system.model.Product;
import com.inventory.system.service.ProductService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.List;

@Controller
@RequestMapping("/alerts")
public class AlertController {

    private final ProductService productService;

    public AlertController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public String lowStockAlerts(Model model) {
        List<Product> alertProducts = productService.findLowAndOutOfStockProducts();
        long outOfStockCount = 0;
        long lowStockOnlyCount = 0;
        for (Product product : alertProducts) {
            if (product.isOutOfStock()) {
                outOfStockCount++;
            } else if (product.isLowStock()) {
                lowStockOnlyCount++;
            }
        }

        model.addAttribute("alertProducts", alertProducts);
        model.addAttribute("outOfStockCount", outOfStockCount);
        model.addAttribute("lowStockOnlyCount", lowStockOnlyCount);
        model.addAttribute("pageTitle", "Low Stock Alerts");
        return "alerts";
    }

    @PostMapping("/restock/{id}")
    public String restockProduct(@PathVariable Long id,
                                 @RequestParam int addQuantity,
                                 RedirectAttributes redirectAttributes) {
        try {
            if (addQuantity <= 0) {
                throw new IllegalArgumentException("Restock quantity must be at least 1.");
            }
            Product updated = productService.adjustStock(id, addQuantity);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Added " + addQuantity + " units to '" + updated.getName()
                            + "'. New stock: " + updated.getAvailableQuantity() + ".");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/alerts";
    }
}
