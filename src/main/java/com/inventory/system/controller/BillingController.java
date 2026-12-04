package com.inventory.system.controller;

import com.inventory.system.model.Customer;
import com.inventory.system.model.PaymentMethod;
import com.inventory.system.model.Product;
import com.inventory.system.model.Sale;
import com.inventory.system.service.CategoryService;
import com.inventory.system.service.CustomerService;
import com.inventory.system.service.ProductService;
import com.inventory.system.service.SaleService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Controller
public class BillingController {

    private final ProductService productService;
    private final CategoryService categoryService;
    private final CustomerService customerService;
    private final SaleService saleService;

    public BillingController(ProductService productService,
                             CategoryService categoryService,
                             CustomerService customerService,
                             SaleService saleService) {
        this.productService = productService;
        this.categoryService = categoryService;
        this.customerService = customerService;
        this.saleService = saleService;
    }

    @GetMapping("/billing")
    public String billingPosPage(Model model) {
        model.addAttribute("products", productService.findAll());
        model.addAttribute("categories", categoryService.findAll());
        model.addAttribute("customers", customerService.findAll());
        model.addAttribute("paymentMethods", PaymentMethod.values());
        model.addAttribute("nextInvoiceNumber", saleService.generateUniqueInvoiceNumber());
        model.addAttribute("pageTitle", "Billing / POS");
        return "billing";
    }

    @GetMapping("/api/billing/products")
    @ResponseBody
    public List<Map<String, Object>> getBillingProducts() {
        return productService.findAll().stream().map(p -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("productCode", p.getProductCode());
            m.put("name", p.getName());
            m.put("categoryId", p.getCategory().getId());
            m.put("categoryName", p.getCategory().getName());
            m.put("sellingPrice", p.getSellingPrice());
            m.put("availableQuantity", p.getAvailableQuantity());
            m.put("minimumStockLevel", p.getMinimumStockLevel());
            m.put("stockStatus", p.getStockStatus());
            return m;
        }).toList();
    }

    @PostMapping("/api/billing/checkout")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> completeCheckout(@RequestBody SaleService.CheckoutRequest request) {
        try {
            Sale saved = saleService.createSale(request);
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("saleId", saved.getId());
            response.put("invoiceNumber", saved.getInvoiceNumber());
            response.put("totalAmount", saved.getTotalAmount());
            response.put("redirectUrl", "/sales/" + saved.getId() + "/invoice");
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "message", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "message", "Unable to complete transaction. Please try again."));
        }
    }

    @PostMapping("/api/billing/customers")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> quickCreateCustomer(@RequestBody Customer customer) {
        try {
            if (customer.getFullName() == null || customer.getFullName().isBlank()) {
                throw new IllegalArgumentException("Customer full name is required.");
            }
            if (customer.getPhoneNumber() == null || customer.getPhoneNumber().isBlank()) {
                throw new IllegalArgumentException("Customer phone number is required.");
            }
            Customer saved = customerService.createCustomer(customer);
            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("success", true);
            resp.put("id", saved.getId());
            resp.put("customerCode", saved.getCustomerCode());
            resp.put("fullName", saved.getFullName());
            resp.put("phoneNumber", saved.getPhoneNumber());
            return ResponseEntity.ok(resp);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", ex.getMessage()));
        }
    }
}
