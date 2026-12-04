package com.inventory.system.controller;

import com.inventory.system.model.Admin;
import com.inventory.system.model.Category;
import com.inventory.system.model.StoreSettings;
import com.inventory.system.service.AdminService;
import com.inventory.system.service.CategoryService;
import com.inventory.system.service.StoreSettingsService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/settings")
public class SettingsController {

    private final StoreSettingsService settingsService;
    private final CategoryService categoryService;
    private final AdminService adminService;

    public SettingsController(StoreSettingsService settingsService,
                              CategoryService categoryService,
                              AdminService adminService) {
        this.settingsService = settingsService;
        this.categoryService = categoryService;
        this.adminService = adminService;
    }

    @GetMapping
    public String settingsPage(Authentication authentication, Model model) {
        Admin admin = adminService.findByUsername(authentication.getName());
        model.addAttribute("settingsForm", settingsService.getSettings());
        model.addAttribute("categories", categoryService.findAll());
        model.addAttribute("admin", admin);
        model.addAttribute("pageTitle", "Settings");
        return "settings";
    }

    @PostMapping("/store")
    public String updateStoreSettings(@Valid @ModelAttribute("settingsForm") StoreSettings form,
                                      BindingResult bindingResult,
                                      RedirectAttributes redirectAttributes) {
        if (bindingResult.hasErrors()) {
            String msg = bindingResult.getFieldErrors().stream()
                    .map(err -> err.getDefaultMessage())
                    .findFirst()
                    .orElse("Please check store settings fields.");
            redirectAttributes.addFlashAttribute("errorMessage", msg);
            return "redirect:/settings";
        }
        settingsService.updateSettings(form);
        redirectAttributes.addFlashAttribute("successMessage", "Store settings updated successfully.");
        return "redirect:/settings";
    }

    @PostMapping("/categories/add")
    public String addCategory(@RequestParam String name,
                              @RequestParam(required = false) String description,
                              RedirectAttributes redirectAttributes) {
        try {
            if (name == null || name.isBlank()) {
                throw new IllegalArgumentException("Category name is required.");
            }
            categoryService.createCategory(new Category(name, description));
            redirectAttributes.addFlashAttribute("successMessage", "Category '" + name.trim() + "' added.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/settings";
    }

    @PostMapping("/categories/update/{id}")
    public String updateCategory(@PathVariable Long id,
                                 @RequestParam String name,
                                 @RequestParam(required = false) String description,
                                 RedirectAttributes redirectAttributes) {
        try {
            if (name == null || name.isBlank()) {
                throw new IllegalArgumentException("Category name is required.");
            }
            categoryService.updateCategory(id, new Category(name, description));
            redirectAttributes.addFlashAttribute("successMessage", "Category updated.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/settings";
    }

    @PostMapping("/categories/delete/{id}")
    public String deleteCategory(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        try {
            categoryService.deleteCategory(id);
            redirectAttributes.addFlashAttribute("successMessage", "Category deleted.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/settings";
    }

    @PostMapping("/admin/profile")
    public String updateAdminProfile(Authentication authentication,
                                     @RequestParam String fullName,
                                     @RequestParam(required = false) String email,
                                     RedirectAttributes redirectAttributes) {
        try {
            adminService.updateProfile(authentication.getName(), fullName, email);
            redirectAttributes.addFlashAttribute("successMessage", "Administrator profile updated.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/settings";
    }

    @PostMapping("/admin/password")
    public String changeAdminPassword(Authentication authentication,
                                      @RequestParam String currentPassword,
                                      @RequestParam String newPassword,
                                      @RequestParam String confirmPassword,
                                      RedirectAttributes redirectAttributes) {
        try {
            adminService.changePassword(authentication.getName(), currentPassword, newPassword, confirmPassword);
            redirectAttributes.addFlashAttribute("successMessage", "Password changed successfully.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/settings";
    }
}
