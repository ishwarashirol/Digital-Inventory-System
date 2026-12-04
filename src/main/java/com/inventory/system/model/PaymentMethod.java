package com.inventory.system.model;

/**
 * Supported payment methods at the Point of Sale (POS).
 */
public enum PaymentMethod {
    CASH("Cash"),
    UPI("UPI"),
    CARD("Card");

    private final String displayName;

    PaymentMethod(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
