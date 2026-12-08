package com.inventory.system;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.inventory.system.model.*;
import com.inventory.system.repository.CategoryRepository;
import com.inventory.system.repository.CustomerRepository;
import com.inventory.system.repository.ProductRepository;
import com.inventory.system.repository.SaleRepository;
import com.inventory.system.service.DashboardService;
import com.inventory.system.service.ProductService;
import com.inventory.system.service.SaleService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:testinventorydb;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.h2.console.enabled=false"
})
@AutoConfigureMockMvc
@Transactional
class DigitalInventoryApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private ProductService productService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private DashboardService dashboardService;

    @Test
    void unauthenticatedRequestsRedirectToLogin() throws Exception {
        mockMvc.perform(get("/dashboard"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrlPattern("**/login"));
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void allProtectedPagesRenderSuccessfully() throws Exception {
        String[] routes = {
                "/dashboard", "/products", "/inventory", "/billing",
                "/sales", "/customers", "/analytics", "/alerts", "/settings"
        };
        for (String route : routes) {
            mockMvc.perform(get(Objects.requireNonNull(route)))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void productValidationRejectsDuplicateProductIdAndNegativeStock() {
        Category cat = categoryRepository.findAll().get(0);
        Product existing = productRepository.findAll().get(0);

        Product duplicate = new Product(existing.getProductCode(), "Duplicate Test", cat, "desc",
                new BigDecimal("10.00"), new BigDecimal("20.00"), 5, 2);

        assertThatThrownBy(() -> productService.createProduct(duplicate, cat.getId()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate Product ID");

        Product negativeStock = new Product("PRD-TEST-NEG", "Negative Stock", cat, "desc",
                new BigDecimal("10.00"), new BigDecimal("20.00"), -3, 2);

        assertThatThrownBy(() -> productService.createProduct(negativeStock, cat.getId()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("negative");
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void billingCheckoutReducesStockTriggersLowStockAlertAndGeneratesPdf() throws Exception {
        Category cat = categoryRepository.findAll().get(0);
        Product testProd = productService.createProduct(
                new Product("PRD-POS-999", "POS Test Item", cat, "Test item",
                        new BigDecimal("50.00"), new BigDecimal("100.00"), 10, 5),
                cat.getId()
        );
        Customer customer = customerRepository.findAll().get(0);

        SaleService.CheckoutItemRequest itemReq = new SaleService.CheckoutItemRequest();
        itemReq.setProductId(testProd.getId());
        itemReq.setQuantity(6); // Drops stock from 10 -> 4 (<= min 5, triggering low-stock alert!)

        SaleService.CheckoutRequest checkoutReq = new SaleService.CheckoutRequest();
        checkoutReq.setCustomerId(customer.getId());
        checkoutReq.setPaymentMethod(PaymentMethod.UPI);
        checkoutReq.setTaxRate(new BigDecimal("10.00"));
        checkoutReq.setItems(List.of(itemReq));

        String responseBody = mockMvc.perform(post("/api/billing/checkout")
                        .with(Objects.requireNonNull(csrf()))
                        .contentType(Objects.requireNonNull(MediaType.APPLICATION_JSON))
                        .content(Objects.requireNonNull(objectMapper.writeValueAsString(checkoutReq))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andReturn().getResponse().getContentAsString();

        Long saleId = objectMapper.readTree(responseBody).get("saleId").asLong();
        Sale savedSale = saleService.findById(saleId);

        assertThat(savedSale.getSubtotal()).isEqualByComparingTo("600.00");
        assertThat(savedSale.getTaxAmount()).isEqualByComparingTo("60.00");
        assertThat(savedSale.getTotalAmount()).isEqualByComparingTo("660.00");

        Product updatedProd = productService.findById(testProd.getId());
        assertThat(updatedProd.getAvailableQuantity()).isEqualTo(4);
        assertThat(updatedProd.isLowStock()).isTrue();

        // Verify invoice view and PDF generation
        mockMvc.perform(get("/sales/" + saleId + "/invoice"))
                .andExpect(status().isOk());

        byte[] pdfBytes = mockMvc.perform(get("/sales/" + saleId + "/invoice/pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(Objects.requireNonNull(MediaType.APPLICATION_PDF)))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(500);

        // Verify overselling is prevented
        SaleService.CheckoutItemRequest overReq = new SaleService.CheckoutItemRequest();
        overReq.setProductId(testProd.getId());
        overReq.setQuantity(99);
        SaleService.CheckoutRequest badCheckout = new SaleService.CheckoutRequest();
        badCheckout.setPaymentMethod(PaymentMethod.CASH);
        badCheckout.setTaxRate(BigDecimal.ZERO);
        badCheckout.setItems(List.of(overReq));

        mockMvc.perform(post("/api/billing/checkout")
                        .with(Objects.requireNonNull(csrf()))
                        .contentType(Objects.requireNonNull(MediaType.APPLICATION_JSON))
                        .content(Objects.requireNonNull(objectMapper.writeValueAsString(badCheckout))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void dashboardSummaryCalculatesDynamicTotals() {
        DashboardService.DashboardSummary summary = dashboardService.getDashboardSummary();
        assertThat(summary.totalProducts()).isEqualTo(productRepository.count());
        assertThat(summary.totalCustomers()).isEqualTo(customerRepository.count());
        assertThat(summary.totalRevenue()).isEqualByComparingTo(saleRepository.sumTotalRevenue());
        assertThat(summary.weeklyLabels()).hasSize(7);
        assertThat(summary.monthlyLabels()).hasSize(6);
    }
}
