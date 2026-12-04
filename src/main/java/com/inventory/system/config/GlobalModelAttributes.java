package com.inventory.system.config;

import com.inventory.system.model.StoreSettings;
import com.inventory.system.repository.AdminRepository;
import com.inventory.system.service.ProductService;
import com.inventory.system.service.StoreSettingsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

/**
 * Provides shared UI attributes (alert counts, store settings, current URI)
 * to all Thymeleaf views for the sidebar and header.
 */
@ControllerAdvice
public class GlobalModelAttributes {

    private final ProductService productService;
    private final StoreSettingsService settingsService;
    private final AdminRepository adminRepository;

    public GlobalModelAttributes(ProductService productService,
                                 StoreSettingsService settingsService,
                                 AdminRepository adminRepository) {
        this.productService = productService;
        this.settingsService = settingsService;
        this.adminRepository = adminRepository;
    }

    @ModelAttribute("lowStockAlertCount")
    public long lowStockAlertCount() {
        return productService.countLowAndOutOfStockProducts();
    }

    @ModelAttribute("storeSettings")
    public StoreSettings storeSettings() {
        return settingsService.getSettings();
    }

    @ModelAttribute("currentAdminName")
    public String currentAdminName() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return "Admin";
        }
        return adminRepository.findByUsernameIgnoreCase(auth.getName())
                .map(admin -> admin.getFullName())
                .orElse(auth.getName());
    }

    @ModelAttribute("currentUri")
    public String currentUri(HttpServletRequest request) {
        return request != null ? request.getRequestURI() : "/";
    }
}
