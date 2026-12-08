package com.inventory.system.controller;

import com.inventory.system.model.PaymentMethod;
import com.inventory.system.model.Sale;
import com.inventory.system.model.StoreSettings;
import com.inventory.system.service.InvoicePdfService;
import com.inventory.system.service.SaleService;
import com.inventory.system.service.StoreSettingsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Controller
@RequestMapping("/sales")
public class SaleController {

    private final SaleService saleService;
    private final InvoicePdfService invoicePdfService;
    private final StoreSettingsService settingsService;

    public SaleController(SaleService saleService,
                          InvoicePdfService invoicePdfService,
                          StoreSettingsService settingsService) {
        this.saleService = saleService;
        this.invoicePdfService = invoicePdfService;
        this.settingsService = settingsService;
    }

    @GetMapping
    public String listSales(@RequestParam(required = false) String invoice,
                            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
                            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
                            @RequestParam(required = false) PaymentMethod paymentMethod,
                            Model model) {
        List<Sale> sales = saleService.searchSales(invoice, fromDate, toDate, paymentMethod);
        BigDecimal filteredTotal = BigDecimal.ZERO;
        for (Sale sale : sales) {
            filteredTotal = filteredTotal.add(sale.getTotalAmount());
        }

        model.addAttribute("sales", sales);
        model.addAttribute("filteredTotal", filteredTotal);
        model.addAttribute("invoice", invoice != null ? invoice : "");
        model.addAttribute("fromDate", fromDate);
        model.addAttribute("toDate", toDate);
        model.addAttribute("selectedPaymentMethod", paymentMethod);
        model.addAttribute("paymentMethods", PaymentMethod.values());
        model.addAttribute("pageTitle", "Sales History");
        return "sales";
    }

    @GetMapping("/{id}/invoice")
    public String viewInvoice(@PathVariable Long id, Model model) {
        Sale sale = saleService.findById(id);
        model.addAttribute("sale", sale);
        model.addAttribute("pageTitle", "Invoice " + sale.getInvoiceNumber());
        return "invoice";
    }

    @GetMapping("/{id}/invoice/pdf")
    public ResponseEntity<byte[]> downloadInvoicePdf(@PathVariable Long id) {
        Sale sale = saleService.findById(id);
        StoreSettings settings = settingsService.getSettings();
        byte[] pdfBytes = invoicePdfService.generateInvoicePdf(sale, settings);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + sale.getInvoiceNumber() + ".pdf\"")
                .contentType(Objects.requireNonNull(MediaType.APPLICATION_PDF))
                .body(pdfBytes);
    }
}
