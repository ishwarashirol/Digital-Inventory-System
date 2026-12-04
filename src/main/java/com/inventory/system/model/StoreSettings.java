package com.inventory.system.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Persistent business configuration for invoices, default GST/tax rate, and currency.
 */
@Entity
@Table(name = "store_settings")
public class StoreSettings {

    @Id
    private Long id = 1L;

    @NotBlank(message = "Store name is required")
    @Column(nullable = false, length = 120)
    private String storeName = "NexaMart Retail & Inventory";

    @Column(length = 180)
    private String tagline = "Quality Goods & Smart Billing";

    @Column(length = 255)
    private String address = "12 MG Road, Tech Park Market, Bengaluru - 560001";

    @Column(length = 30)
    private String phone = "+91 98765 43210";

    @Column(length = 120)
    private String email = "billing@nexamart.local";

    @Column(length = 40)
    private String taxId = "29ABCDE1234F1Z5";

    @NotNull(message = "Default GST/Tax rate is required")
    @DecimalMin(value = "0.00", message = "Tax rate cannot be negative")
    @DecimalMax(value = "100.00", message = "Tax rate cannot exceed 100%")
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal defaultTaxRate = new BigDecimal("5.00");

    @NotBlank(message = "Currency symbol is required")
    @Column(nullable = false, length = 10)
    private String currencySymbol = "₹";

    public StoreSettings() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStoreName() {
        return storeName;
    }

    public void setStoreName(String storeName) {
        this.storeName = storeName;
    }

    public String getTagline() {
        return tagline;
    }

    public void setTagline(String tagline) {
        this.tagline = tagline;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getTaxId() {
        return taxId;
    }

    public void setTaxId(String taxId) {
        this.taxId = taxId;
    }

    public BigDecimal getDefaultTaxRate() {
        return defaultTaxRate;
    }

    public void setDefaultTaxRate(BigDecimal defaultTaxRate) {
        this.defaultTaxRate = defaultTaxRate;
    }

    public String getCurrencySymbol() {
        return currencySymbol;
    }

    public void setCurrencySymbol(String currencySymbol) {
        this.currencySymbol = currencySymbol;
    }
}
