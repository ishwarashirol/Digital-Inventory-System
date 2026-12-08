package com.inventory.system.controller;

import com.inventory.system.model.Customer;
import com.inventory.system.model.Sale;
import com.inventory.system.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.math.BigDecimal;
import java.util.List;

@Controller
@RequestMapping("/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public String listCustomers(@RequestParam(required = false) String keyword, Model model) {
        model.addAttribute("customers", customerService.searchCustomers(keyword));
        model.addAttribute("orderCounts", customerService.getOrderCountByCustomer());
        model.addAttribute("totalSpentMap", customerService.getTotalSpentByCustomer());
        model.addAttribute("keyword", keyword != null ? keyword : "");
        if (!model.containsAttribute("newCustomer")) {
            model.addAttribute("newCustomer", new Customer());
        }
        model.addAttribute("pageTitle", "Customers");
        return "customers";
    }

    @PostMapping("/save")
    public String saveCustomer(@Valid @ModelAttribute("newCustomer") Customer customer,
                               BindingResult bindingResult,
                               RedirectAttributes redirectAttributes) {
        if (bindingResult.hasErrors()) {
            String msg = bindingResult.getFieldErrors().stream()
                    .map(err -> err.getDefaultMessage())
                    .findFirst()
                    .orElse("Please check customer details.");
            redirectAttributes.addFlashAttribute("errorMessage", msg);
            return "redirect:/customers";
        }
        try {
            Customer saved = customerService.createCustomer(customer);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Customer '" + saved.getFullName() + "' added successfully.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/customers";
    }

    @PostMapping("/update/{id}")
    public String updateCustomer(@PathVariable Long id,
                                 @RequestParam String fullName,
                                 @RequestParam String phoneNumber,
                                 @RequestParam(required = false) String email,
                                 @RequestParam(required = false) String address,
                                 RedirectAttributes redirectAttributes) {
        try {
            if (fullName == null || fullName.isBlank() || phoneNumber == null || phoneNumber.isBlank()) {
                throw new IllegalArgumentException("Full name and phone number are required.");
            }
            Customer updated = new Customer();
            updated.setFullName(fullName);
            updated.setPhoneNumber(phoneNumber);
            updated.setEmail(email);
            updated.setAddress(address);
            customerService.updateCustomer(id, updated);
            redirectAttributes.addFlashAttribute("successMessage",
                    "Customer '" + fullName.trim() + "' updated successfully.");
        } catch (IllegalArgumentException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/customers";
    }

    @PostMapping("/delete/{id}")
    public String deleteCustomer(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        try {
            customerService.deleteCustomer(id);
            redirectAttributes.addFlashAttribute("successMessage", "Customer deleted successfully.");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/customers";
    }

    @GetMapping("/{id}")
    public String customerDetails(@PathVariable Long id, Model model) {
        Customer customer = customerService.findById(id);
        List<Sale> purchases = customerService.getPurchaseHistory(id);
        BigDecimal totalSpent = BigDecimal.ZERO;
        for (Sale purchase : purchases) {
            totalSpent = totalSpent.add(purchase.getTotalAmount());
        }

        model.addAttribute("customer", customer);
        model.addAttribute("purchases", purchases);
        model.addAttribute("totalSpent", totalSpent);
        model.addAttribute("pageTitle", "Customer: " + customer.getFullName());
        return "customer-detail";
    }
}
