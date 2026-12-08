package com.inventory.system.service;

import com.inventory.system.model.*;
import com.inventory.system.repository.CustomerRepository;
import com.inventory.system.repository.ProductRepository;
import com.inventory.system.repository.SaleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class SaleService {

    private static final DateTimeFormatter INV_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final StoreSettingsService settingsService;

    public SaleService(SaleRepository saleRepository,
                       ProductRepository productRepository,
                       CustomerRepository customerRepository,
                       StoreSettingsService settingsService) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.settingsService = settingsService;
    }

    public List<Sale> findAll() {
        return saleRepository.searchSales(null, null, null, null);
    }

    public Sale findById(Long id) {
        Long nonNullId = Objects.requireNonNull(id, "Sale ID is required");
        return saleRepository.findById(nonNullId)
                .orElseThrow(() -> new IllegalArgumentException("Invoice/Sale not found with ID: " + id));
    }

    public List<Sale> searchSales(String invoiceKeyword, LocalDate fromDate, LocalDate toDate, PaymentMethod paymentMethod) {
        LocalDateTime start = fromDate != null ? fromDate.atStartOfDay() : null;
        LocalDateTime end = toDate != null ? toDate.atTime(LocalTime.MAX) : null;
        String cleanKeyword = invoiceKeyword != null ? invoiceKeyword.trim() : "";
        return saleRepository.searchSales(cleanKeyword, start, end, paymentMethod);
    }

    /**
     * Completes a POS sale atomically: validates stock, deducts inventory,
     * calculates subtotal/tax/total, generates unique invoice number, and persists.
     */
    @Transactional
    public Sale createSale(CheckoutRequest request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Your cart is empty. Please add at least one product.");
        }
        if (request.getPaymentMethod() == null) {
            throw new IllegalArgumentException("Please select a payment method (Cash, UPI, or Card).");
        }

        BigDecimal taxRate = request.getTaxRate();
        if (taxRate == null) {
            taxRate = settingsService.getSettings().getDefaultTaxRate();
        }
        if (taxRate.compareTo(BigDecimal.ZERO) < 0 || taxRate.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException("GST/Tax rate must be between 0% and 100%.");
        }

        // Merge duplicate product entries in cart safely
        Map<Long, Integer> mergedQuantities = new LinkedHashMap<>();
        for (CheckoutItemRequest itemReq : request.getItems()) {
            if (itemReq.getProductId() == null || itemReq.getQuantity() == null || itemReq.getQuantity() <= 0) {
                throw new IllegalArgumentException("All cart items must have a valid product and quantity of at least 1.");
            }
            Long productId = itemReq.getProductId();
            mergedQuantities.put(productId, mergedQuantities.getOrDefault(productId, 0) + itemReq.getQuantity());
        }

        Sale sale = new Sale();
        sale.setInvoiceNumber(generateUniqueInvoiceNumber());
        sale.setSaleDate(LocalDateTime.now());
        sale.setPaymentMethod(request.getPaymentMethod());
        sale.setTaxRate(taxRate.setScale(2, RoundingMode.HALF_UP));
        sale.setNotes(request.getNotes() != null ? request.getNotes().trim() : "");

        if (request.getCustomerId() != null) {
            Long customerId = Objects.requireNonNull(request.getCustomerId());
            Customer customer = customerRepository.findById(customerId)
                    .orElseThrow(() -> new IllegalArgumentException("Selected customer not found."));
            sale.setCustomer(customer);
            sale.setCustomerName(customer.getFullName());
        } else {
            sale.setCustomer(null);
            sale.setCustomerName("Walk-in Customer");
        }

        BigDecimal subtotal = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : mergedQuantities.entrySet()) {
            Long productId = entry.getKey();
            int qty = entry.getValue();

            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new IllegalArgumentException("Product not found with ID: " + productId));

            if (product.getAvailableQuantity() < qty) {
                throw new IllegalStateException("Insufficient stock for '" + product.getName()
                        + "'. Available: " + product.getAvailableQuantity() + ", Requested: " + qty + ".");
            }

            // Deduct stock atomically
            product.setAvailableQuantity(product.getAvailableQuantity() - qty);
            productRepository.save(product);

            BigDecimal lineTotal = product.getSellingPrice()
                    .multiply(BigDecimal.valueOf(qty))
                    .setScale(2, RoundingMode.HALF_UP);

            SaleItem saleItem = new SaleItem();
            saleItem.setProduct(product);
            saleItem.setProductCode(product.getProductCode());
            saleItem.setProductName(product.getName());
            saleItem.setQuantity(qty);
            saleItem.setPurchasePrice(product.getPurchasePrice());
            saleItem.setUnitPrice(product.getSellingPrice());
            saleItem.setLineTotal(lineTotal);

            sale.addItem(saleItem);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal taxAmount = subtotal
                .multiply(taxRate)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = subtotal.add(taxAmount).setScale(2, RoundingMode.HALF_UP);

        sale.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        sale.setTaxAmount(taxAmount);
        sale.setTotalAmount(totalAmount);

        return saleRepository.save(sale);
    }

    public synchronized String generateUniqueInvoiceNumber() {
        String datePart = LocalDate.now().format(INV_DATE_FMT);
        long seq = saleRepository.count() + 1;
        String candidate = String.format("INV-%s-%04d", datePart, seq);
        while (saleRepository.existsByInvoiceNumberIgnoreCase(candidate)) {
            seq++;
            candidate = String.format("INV-%s-%04d", datePart, seq);
        }
        return candidate;
    }

    public static class CheckoutRequest {
        private Long customerId;
        private BigDecimal taxRate;
        private PaymentMethod paymentMethod;
        private String notes;
        private List<CheckoutItemRequest> items;

        public Long getCustomerId() {
            return customerId;
        }

        public void setCustomerId(Long customerId) {
            this.customerId = customerId;
        }

        public BigDecimal getTaxRate() {
            return taxRate;
        }

        public void setTaxRate(BigDecimal taxRate) {
            this.taxRate = taxRate;
        }

        public PaymentMethod getPaymentMethod() {
            return paymentMethod;
        }

        public void setPaymentMethod(PaymentMethod paymentMethod) {
            this.paymentMethod = paymentMethod;
        }

        public String getNotes() {
            return notes;
        }

        public void setNotes(String notes) {
            this.notes = notes;
        }

        public List<CheckoutItemRequest> getItems() {
            return items;
        }

        public void setItems(List<CheckoutItemRequest> items) {
            this.items = items;
        }
    }

    public static class CheckoutItemRequest {
        private Long productId;
        private Integer quantity;

        public Long getProductId() {
            return productId;
        }

        public void setProductId(Long productId) {
            this.productId = productId;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }
    }
}
