package com.inventory.system.service;

import com.inventory.system.model.Sale;
import com.inventory.system.model.SaleItem;
import com.inventory.system.model.StoreSettings;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;

/**
 * Generates clean, printable PDF tax invoices using the free open-source OpenPDF library.
 */
@Service
public class InvoicePdfService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    public byte[] generateInvoicePdf(Sale sale, StoreSettings settings) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 36, 36);
        PdfWriter.getInstance(document, out);

        document.open();

        String currency = formatPdfCurrency(settings.getCurrencySymbol());
        Color navy = new Color(15, 23, 42);
        Color accent = new Color(37, 99, 235);
        Color muted = new Color(100, 116, 139);
        Color rowAlt = new Color(248, 250, 252);

        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, navy);
        Font subtitleFont = FontFactory.getFont(FontFactory.HELVETICA, 10, muted);
        Font badgeFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, accent);
        Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, navy);
        Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.DARK_GRAY);
        Font tableHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
        Font totalFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, navy);

        // Header table
        PdfPTable headerTable = new PdfPTable(2);
        headerTable.setWidthPercentage(100);
        headerTable.setWidths(new float[]{60f, 40f});

        PdfPCell storeCell = new PdfPCell();
        storeCell.setBorder(Rectangle.NO_BORDER);
        storeCell.addElement(new Paragraph(settings.getStoreName(), titleFont));
        if (settings.getTagline() != null && !settings.getTagline().isBlank()) {
            storeCell.addElement(new Paragraph(settings.getTagline(), subtitleFont));
        }
        if (settings.getAddress() != null && !settings.getAddress().isBlank()) {
            storeCell.addElement(new Paragraph(settings.getAddress(), normalFont));
        }
        storeCell.addElement(new Paragraph("Phone: " + safe(settings.getPhone())
                + "  |  GSTIN/Tax ID: " + safe(settings.getTaxId()), subtitleFont));

        PdfPCell invCell = new PdfPCell();
        invCell.setBorder(Rectangle.NO_BORDER);
        invCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        Paragraph invLabel = new Paragraph("TAX INVOICE", badgeFont);
        invLabel.setAlignment(Element.ALIGN_RIGHT);
        invCell.addElement(invLabel);

        Paragraph invNum = new Paragraph("Invoice #: " + sale.getInvoiceNumber(), sectionFont);
        invNum.setAlignment(Element.ALIGN_RIGHT);
        invCell.addElement(invNum);

        Paragraph invDate = new Paragraph("Date: " + sale.getSaleDate().format(DATE_FMT), normalFont);
        invDate.setAlignment(Element.ALIGN_RIGHT);
        invCell.addElement(invDate);

        Paragraph payMethod = new Paragraph("Payment: " + sale.getPaymentMethod().getDisplayName(), normalFont);
        payMethod.setAlignment(Element.ALIGN_RIGHT);
        invCell.addElement(payMethod);

        headerTable.addCell(storeCell);
        headerTable.addCell(invCell);
        document.add(headerTable);

        document.add(new Paragraph(" "));

        // Customer details box
        PdfPTable custTable = new PdfPTable(1);
        custTable.setWidthPercentage(100);
        PdfPCell custCell = new PdfPCell();
        custCell.setBackgroundColor(rowAlt);
        custCell.setPadding(10);
        custCell.setBorderColor(new Color(226, 232, 240));
        custCell.addElement(new Paragraph("BILLED TO:", sectionFont));
        custCell.addElement(new Paragraph(sale.getCustomerName(), normalFont));
        if (sale.getCustomer() != null) {
            custCell.addElement(new Paragraph("Phone: " + safe(sale.getCustomer().getPhoneNumber())
                    + (sale.getCustomer().getEmail() != null && !sale.getCustomer().getEmail().isBlank()
                    ? "  |  Email: " + sale.getCustomer().getEmail() : ""), subtitleFont));
            if (sale.getCustomer().getAddress() != null && !sale.getCustomer().getAddress().isBlank()) {
                custCell.addElement(new Paragraph("Address: " + sale.getCustomer().getAddress(), subtitleFont));
            }
        }
        custTable.addCell(custCell);
        document.add(custTable);

        document.add(new Paragraph(" "));

        // Line items table
        PdfPTable itemsTable = new PdfPTable(5);
        itemsTable.setWidthPercentage(100);
        itemsTable.setWidths(new float[]{16f, 38f, 16f, 12f, 18f});

        String[] headers = {"Product ID", "Item Name", "Unit Price", "Qty", "Line Total"};
        for (int i = 0; i < headers.length; i++) {
            PdfPCell cell = new PdfPCell(new Phrase(headers[i], tableHeaderFont));
            cell.setBackgroundColor(navy);
            cell.setPadding(8);
            cell.setBorderColor(navy);
            if (i >= 2) {
                cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            }
            itemsTable.addCell(cell);
        }

        boolean alternate = false;
        for (SaleItem item : sale.getItems()) {
            Color bg = alternate ? rowAlt : Color.WHITE;
            alternate = !alternate;

            addBodyCell(itemsTable, item.getProductCode(), normalFont, bg, Element.ALIGN_LEFT);
            addBodyCell(itemsTable, item.getProductName(), normalFont, bg, Element.ALIGN_LEFT);
            addBodyCell(itemsTable, currency + formatMoney(item.getUnitPrice()), normalFont, bg, Element.ALIGN_RIGHT);
            addBodyCell(itemsTable, String.valueOf(item.getQuantity()), normalFont, bg, Element.ALIGN_RIGHT);
            addBodyCell(itemsTable, currency + formatMoney(item.getLineTotal()), normalFont, bg, Element.ALIGN_RIGHT);
        }

        document.add(itemsTable);
        document.add(new Paragraph(" "));

        // Totals table
        PdfPTable totalsTable = new PdfPTable(2);
        totalsTable.setWidthPercentage(42);
        totalsTable.setHorizontalAlignment(Element.ALIGN_RIGHT);
        totalsTable.setWidths(new float[]{55f, 45f});

        addTotalRow(totalsTable, "Subtotal", currency + formatMoney(sale.getSubtotal()), normalFont, false);
        addTotalRow(totalsTable, "GST / Tax (" + sale.getTaxRate() + "%)",
                currency + formatMoney(sale.getTaxAmount()), normalFont, false);
        addTotalRow(totalsTable, "Grand Total", currency + formatMoney(sale.getTotalAmount()), totalFont, true);

        document.add(totalsTable);

        if (sale.getNotes() != null && !sale.getNotes().isBlank()) {
            document.add(new Paragraph(" "));
            document.add(new Paragraph("Notes: " + sale.getNotes(), subtitleFont));
        }

        document.add(new Paragraph(" "));
        Paragraph footer = new Paragraph("Thank you for your business! Generated by " + settings.getStoreName(), subtitleFont);
        footer.setAlignment(Element.ALIGN_CENTER);
        document.add(footer);

        document.close();
        return out.toByteArray();
    }

    private void addBodyCell(PdfPTable table, String text, Font font, Color bg, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(bg);
        cell.setPadding(7);
        cell.setBorderColor(new Color(226, 232, 240));
        cell.setHorizontalAlignment(align);
        table.addCell(cell);
    }

    private void addTotalRow(PdfPTable table, String label, String value, Font font, boolean highlight) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, font));
        PdfPCell valCell = new PdfPCell(new Phrase(value, font));
        labelCell.setPadding(6);
        valCell.setPadding(6);
        valCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        if (highlight) {
            Color bg = new Color(239, 246, 255);
            labelCell.setBackgroundColor(bg);
            valCell.setBackgroundColor(bg);
        }
        labelCell.setBorderColor(new Color(203, 213, 225));
        valCell.setBorderColor(new Color(203, 213, 225));
        table.addCell(labelCell);
        table.addCell(valCell);
    }

    private String formatPdfCurrency(String symbol) {
        if (symbol == null || symbol.isBlank() || symbol.contains("₹")) {
            return "Rs. ";
        }
        return symbol + " ";
    }

    private String formatMoney(BigDecimal val) {
        return val == null ? "0.00" : String.format("%,.2f", val);
    }

    private String safe(String val) {
        return val == null || val.isBlank() ? "-" : val;
    }
}
