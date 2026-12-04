package com.inventory.system.config;

import com.inventory.system.model.*;
import com.inventory.system.repository.*;
import com.inventory.system.service.StoreSettingsService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Seeds default administrator credentials and starter business data on first launch.
 * All subsequent changes persist permanently in the database.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final AdminRepository adminRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;
    private final StoreSettingsService settingsService;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(AdminRepository adminRepository,
                           CategoryRepository categoryRepository,
                           ProductRepository productRepository,
                           CustomerRepository customerRepository,
                           SaleRepository saleRepository,
                           StoreSettingsService settingsService,
                           PasswordEncoder passwordEncoder) {
        this.adminRepository = adminRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
        this.settingsService = settingsService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        // 1. Ensure default admin exists
        if (adminRepository.count() == 0) {
            Admin defaultAdmin = new Admin(
                    "admin",
                    passwordEncoder.encode("admin123"),
                    "Store Administrator",
                    "admin@nexamart.local"
            );
            adminRepository.save(defaultAdmin);
        }

        // 2. Ensure store settings exist
        settingsService.getSettings();

        // 3. Seed starter categories, products, customers, and sample sales only on empty DB
        if (categoryRepository.count() > 0 || productRepository.count() > 0) {
            return;
        }

        Category groceries = categoryRepository.save(new Category("Groceries", "Rice, grains, pulses, cooking oils & daily essentials"));
        Category beverages = categoryRepository.save(new Category("Beverages", "Tea, coffee, juices & bottled drinks"));
        Category dairy = categoryRepository.save(new Category("Dairy & Bakery", "Milk, butter, bread & biscuits"));
        Category stationery = categoryRepository.save(new Category("Stationery", "Notebooks, pens, folders & office supplies"));
        Category personalCare = categoryRepository.save(new Category("Personal Care", "Soaps, shampoos & hygiene essentials"));
        Category snacks = categoryRepository.save(new Category("Snacks", "Chips, namkeen & confectioneries"));

        Product p1 = productRepository.save(new Product("PRD-1001", "Basmati Rice (5 kg)", groceries,
                "Premium aged long-grain basmati rice pack",
                new BigDecimal("420.00"), new BigDecimal("520.00"), 38, 10));
        Product p2 = productRepository.save(new Product("PRD-1002", "Sunflower Cooking Oil (1 L)", groceries,
                "Refined light sunflower oil pouch",
                new BigDecimal("118.00"), new BigDecimal("145.00"), 45, 12));
        Product p3 = productRepository.save(new Product("PRD-1003", "Toor Dal Premium (1 kg)", groceries,
                "Unpolished yellow pigeon peas",
                new BigDecimal("135.00"), new BigDecimal("168.00"), 8, 10)); // Low stock
        Product p4 = productRepository.save(new Product("PRD-1004", "Classic Filter Coffee (250 g)", beverages,
                "Rich roasted coffee powder blend",
                new BigDecimal("160.00"), new BigDecimal("210.00"), 26, 8));
        Product p5 = productRepository.save(new Product("PRD-1005", "Assam Gold Tea (500 g)", beverages,
                "Strong CTC Assam tea leaves",
                new BigDecimal("190.00"), new BigDecimal("245.00"), 22, 8));
        Product p6 = productRepository.save(new Product("PRD-1006", "Fresh Cream Butter (500 g)", dairy,
                "Pasteurized salted table butter",
                new BigDecimal("225.00"), new BigDecimal("275.00"), 5, 10)); // Low stock
        Product p7 = productRepository.save(new Product("PRD-1007", "Whole Wheat Bread", dairy,
                "400g sliced brown whole wheat loaf",
                new BigDecimal("35.00"), new BigDecimal("48.00"), 18, 6));
        Product p8 = productRepository.save(new Product("PRD-1008", "Classmate A4 Notebook (240p)", stationery,
                "Single-ruled spiral bound A4 register",
                new BigDecimal("58.00"), new BigDecimal("85.00"), 64, 15));
        Product p9 = productRepository.save(new Product("PRD-1009", "Gel Pen Value Pack (10 pcs)", stationery,
                "Smooth blue ink 0.5mm gel pens",
                new BigDecimal("65.00"), new BigDecimal("100.00"), 0, 10)); // Out of stock
        Product p10 = productRepository.save(new Product("PRD-1010", "Herbal Bath Soap (Pack of 4)", personalCare,
                "Natural aloe and neem moisturizing soap",
                new BigDecimal("110.00"), new BigDecimal("150.00"), 30, 10));
        Product p11 = productRepository.save(new Product("PRD-1011", "Salted Potato Chips (90 g)", snacks,
                "Crispy classic salted wafer pack",
                new BigDecimal("22.00"), new BigDecimal("35.00"), 52, 15));
        Product p12 = productRepository.save(new Product("PRD-1012", "Roasted Almonds Jar (250 g)", snacks,
                "Lightly salted California almonds",
                new BigDecimal("240.00"), new BigDecimal("320.00"), 6, 8)); // Low stock

        // Seed customers
        Customer c1 = customerRepository.save(new Customer("CUST-1001", "Aarav Sharma", "9845012345",
                "aarav.sharma@example.com", "42 Indiranagar 2nd Stage, Bengaluru"));
        Customer c2 = customerRepository.save(new Customer("CUST-1002", "Priya Nair", "9900123456",
                "priya.nair@example.com", "15 Koramangala 4th Block, Bengaluru"));
        Customer c3 = customerRepository.save(new Customer("CUST-1003", "Rohan Kulkarni", "9741234567",
                "rohan.k@example.com", "88 Jayanagar East, Bengaluru"));
        Customer c4 = customerRepository.save(new Customer("CUST-1004", "Meera Iyer", "9611223344",
                "meera.iyer@example.com", "23 Malleswaram 8th Cross, Bengaluru"));
        Customer c5 = customerRepository.save(new Customer("CUST-1005", "Vikram Desai", "9880998877",
                "vikram.desai@example.com", "7 Whitefield Main Rd, Bengaluru"));

        // Seed sample historical & today's sales so charts & analytics are rich right away
        LocalDateTime now = LocalDateTime.now();
        createSampleSale("INV-SAMPLE-001", c1, now.minusDays(45), PaymentMethod.CASH,
                List.of(new SampleLine(p1, 2), new SampleLine(p2, 3), new SampleLine(p8, 4)));
        createSampleSale("INV-SAMPLE-002", c2, now.minusDays(28), PaymentMethod.UPI,
                List.of(new SampleLine(p4, 2), new SampleLine(p5, 2), new SampleLine(p10, 1)));
        createSampleSale("INV-SAMPLE-003", c3, now.minusDays(18), PaymentMethod.CARD,
                List.of(new SampleLine(p1, 1), new SampleLine(p8, 6), new SampleLine(p11, 5)));
        createSampleSale("INV-SAMPLE-004", c4, now.minusDays(6).withHour(11), PaymentMethod.UPI,
                List.of(new SampleLine(p2, 4), new SampleLine(p7, 3), new SampleLine(p11, 4)));
        createSampleSale("INV-SAMPLE-005", c5, now.minusDays(5).withHour(16), PaymentMethod.CASH,
                List.of(new SampleLine(p1, 2), new SampleLine(p5, 2), new SampleLine(p12, 1)));
        createSampleSale("INV-SAMPLE-006", c1, now.minusDays(4).withHour(14), PaymentMethod.CARD,
                List.of(new SampleLine(p4, 3), new SampleLine(p10, 2)));
        createSampleSale("INV-SAMPLE-007", c2, now.minusDays(3).withHour(18), PaymentMethod.UPI,
                List.of(new SampleLine(p8, 5), new SampleLine(p2, 2), new SampleLine(p6, 1)));
        createSampleSale("INV-SAMPLE-008", c3, now.minusDays(2).withHour(12), PaymentMethod.UPI,
                List.of(new SampleLine(p1, 1), new SampleLine(p7, 4), new SampleLine(p11, 6)));
        createSampleSale("INV-SAMPLE-009", c4, now.minusDays(1).withHour(17), PaymentMethod.CARD,
                List.of(new SampleLine(p5, 3), new SampleLine(p10, 2), new SampleLine(p12, 2)));
        createSampleSale("INV-SAMPLE-010", c5, now.minusHours(2), PaymentMethod.UPI,
                List.of(new SampleLine(p1, 1), new SampleLine(p2, 2), new SampleLine(p8, 3), new SampleLine(p11, 2)));
    }

    private void createSampleSale(String invoiceNumber, Customer customer, LocalDateTime date,
                                  PaymentMethod paymentMethod, List<SampleLine> lines) {
        Sale sale = new Sale();
        sale.setInvoiceNumber(invoiceNumber);
        sale.setCustomer(customer);
        sale.setCustomerName(customer != null ? customer.getFullName() : "Walk-in Customer");
        sale.setSaleDate(date);
        sale.setPaymentMethod(paymentMethod);
        BigDecimal taxRate = new BigDecimal("5.00");
        sale.setTaxRate(taxRate);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (SampleLine line : lines) {
            Product p = line.product();
            BigDecimal lineTotal = p.getSellingPrice().multiply(BigDecimal.valueOf(line.qty()))
                    .setScale(2, RoundingMode.HALF_UP);
            SaleItem item = new SaleItem();
            item.setProduct(p);
            item.setProductCode(p.getProductCode());
            item.setProductName(p.getName());
            item.setQuantity(line.qty());
            item.setPurchasePrice(p.getPurchasePrice());
            item.setUnitPrice(p.getSellingPrice());
            item.setLineTotal(lineTotal);
            sale.addItem(item);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal taxAmount = subtotal.multiply(taxRate).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        sale.setSubtotal(subtotal);
        sale.setTaxAmount(taxAmount);
        sale.setTotalAmount(subtotal.add(taxAmount));
        saleRepository.save(sale);
    }

    private record SampleLine(Product product, int qty) {
    }
}
