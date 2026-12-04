package com.inventory.system.service;

import com.inventory.system.model.PaymentMethod;
import com.inventory.system.model.Sale;
import com.inventory.system.model.SaleItem;
import com.inventory.system.repository.SaleRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("dd MMM");
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("MMM yy");

    private final SaleRepository saleRepository;

    public AnalyticsService(SaleRepository saleRepository) {
        this.saleRepository = saleRepository;
    }

    public AnalyticsReport generateReport(LocalDate startDate, LocalDate endDate) {
        LocalDate today = LocalDate.now();
        if (endDate == null) {
            endDate = today;
        }
        if (startDate == null) {
            startDate = endDate.minusDays(29);
        }
        if (startDate.isAfter(endDate)) {
            LocalDate tmp = startDate;
            startDate = endDate;
            endDate = tmp;
        }

        // Fixed period comparison summaries (Daily, Weekly, Monthly, Yearly)
        PeriodStats dailyStats = computePeriodStats(today, today);
        PeriodStats weeklyStats = computePeriodStats(today.minusDays(6), today);
        PeriodStats monthlyStats = computePeriodStats(today.withDayOfMonth(1), today);
        PeriodStats yearlyStats = computePeriodStats(today.withDayOfYear(1), today);

        // Filtered range data
        List<Sale> rangeSales = saleRepository.findBySaleDateBetweenOrderBySaleDateAsc(
                startDate.atStartOfDay(), endDate.atTime(LocalTime.MAX));

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal totalTax = BigDecimal.ZERO;
        BigDecimal totalProfit = BigDecimal.ZERO;
        long totalTransactions = rangeSales.size();
        int totalItemsSold = 0;

        Map<PaymentMethod, BigDecimal> paymentTotals = new EnumMap<>(PaymentMethod.class);
        Map<PaymentMethod, Long> paymentCounts = new EnumMap<>(PaymentMethod.class);
        for (PaymentMethod pm : PaymentMethod.values()) {
            paymentTotals.put(pm, BigDecimal.ZERO);
            paymentCounts.put(pm, 0L);
        }

        Map<String, BigDecimal> categoryRevenue = new LinkedHashMap<>();
        Map<String, ProductSalesRow> productSalesMap = new LinkedHashMap<>();

        for (Sale sale : rangeSales) {
            totalRevenue = totalRevenue.add(sale.getTotalAmount());
            totalTax = totalTax.add(sale.getTaxAmount());
            paymentTotals.merge(sale.getPaymentMethod(), sale.getTotalAmount(), BigDecimal::add);
            paymentCounts.merge(sale.getPaymentMethod(), 1L, Long::sum);

            for (SaleItem item : sale.getItems()) {
                totalItemsSold += item.getQuantity();
                BigDecimal cost = item.getPurchasePrice().multiply(BigDecimal.valueOf(item.getQuantity()));
                BigDecimal itemProfit = item.getLineTotal().subtract(cost);
                totalProfit = totalProfit.add(itemProfit);

                String catName = (item.getProduct() != null && item.getProduct().getCategory() != null)
                        ? item.getProduct().getCategory().getName()
                        : "General";
                categoryRevenue.merge(catName, item.getLineTotal(), BigDecimal::add);

                String key = item.getProductCode();
                ProductSalesRow row = productSalesMap.computeIfAbsent(key, k -> new ProductSalesRow(
                        item.getProductCode(),
                        item.getProductName(),
                        catName,
                        0,
                        BigDecimal.ZERO,
                        BigDecimal.ZERO
                ));
                row.setQuantitySold(row.getQuantitySold() + item.getQuantity());
                row.setRevenue(row.getRevenue().add(item.getLineTotal()));
                row.setProfit(row.getProfit().add(itemProfit));
            }
        }

        BigDecimal averageOrderValue = totalTransactions > 0
                ? totalRevenue.divide(BigDecimal.valueOf(totalTransactions), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<ProductSalesRow> productAnalysis = productSalesMap.values().stream()
                .sorted(Comparator.comparing(ProductSalesRow::getRevenue).reversed())
                .collect(Collectors.toList());

        List<ProductSalesRow> bestSellingProducts = productSalesMap.values().stream()
                .sorted(Comparator.comparingInt(ProductSalesRow::getQuantitySold).reversed())
                .limit(6)
                .collect(Collectors.toList());

        // Trend chart series (daily if <= 45 days, else monthly)
        List<String> trendLabels = new ArrayList<>();
        List<BigDecimal> trendRevenue = new ArrayList<>();
        List<Long> trendTransactions = new ArrayList<>();

        long daysBetween = ChronoUnit.DAYS.between(startDate, endDate);
        if (daysBetween <= 45) {
            Map<LocalDate, BigDecimal> dayRev = new LinkedHashMap<>();
            Map<LocalDate, Long> dayCnt = new LinkedHashMap<>();
            for (LocalDate d = startDate; !d.isAfter(endDate); d = d.plusDays(1)) {
                dayRev.put(d, BigDecimal.ZERO);
                dayCnt.put(d, 0L);
            }
            for (Sale s : rangeSales) {
                LocalDate d = s.getSaleDate().toLocalDate();
                dayRev.computeIfPresent(d, (k, v) -> v.add(s.getTotalAmount()));
                dayCnt.computeIfPresent(d, (k, v) -> v + 1);
            }
            dayRev.forEach((d, r) -> {
                trendLabels.add(d.format(DAY_FMT));
                trendRevenue.add(r);
                trendTransactions.add(dayCnt.get(d));
            });
        } else {
            YearMonth startYm = YearMonth.from(startDate);
            YearMonth endYm = YearMonth.from(endDate);
            Map<YearMonth, BigDecimal> monRev = new LinkedHashMap<>();
            Map<YearMonth, Long> monCnt = new LinkedHashMap<>();
            for (YearMonth ym = startYm; !ym.isAfter(endYm); ym = ym.plusMonths(1)) {
                monRev.put(ym, BigDecimal.ZERO);
                monCnt.put(ym, 0L);
            }
            for (Sale s : rangeSales) {
                YearMonth ym = YearMonth.from(s.getSaleDate());
                monRev.computeIfPresent(ym, (k, v) -> v.add(s.getTotalAmount()));
                monCnt.computeIfPresent(ym, (k, v) -> v + 1);
            }
            monRev.forEach((ym, r) -> {
                trendLabels.add(ym.format(MONTH_FMT));
                trendRevenue.add(r);
                trendTransactions.add(monCnt.get(ym));
            });
        }

        // Category chart lists
        List<String> categoryLabels = new ArrayList<>(categoryRevenue.keySet());
        List<BigDecimal> categoryValues = new ArrayList<>(categoryRevenue.values());

        // Payment chart lists
        List<String> paymentLabels = Arrays.stream(PaymentMethod.values())
                .map(PaymentMethod::getDisplayName)
                .collect(Collectors.toList());
        List<BigDecimal> paymentValues = Arrays.stream(PaymentMethod.values())
                .map(paymentTotals::get)
                .collect(Collectors.toList());
        List<Long> paymentCountList = Arrays.stream(PaymentMethod.values())
                .map(paymentCounts::get)
                .collect(Collectors.toList());

        return new AnalyticsReport(
                startDate,
                endDate,
                dailyStats,
                weeklyStats,
                monthlyStats,
                yearlyStats,
                totalRevenue,
                totalTax,
                totalProfit,
                totalTransactions,
                totalItemsSold,
                averageOrderValue,
                productAnalysis,
                bestSellingProducts,
                trendLabels,
                trendRevenue,
                trendTransactions,
                categoryLabels,
                categoryValues,
                paymentLabels,
                paymentValues,
                paymentCountList
        );
    }

    private PeriodStats computePeriodStats(LocalDate start, LocalDate end) {
        LocalDateTime s = start.atStartOfDay();
        LocalDateTime e = end.atTime(LocalTime.MAX);
        BigDecimal rev = saleRepository.sumRevenueBetween(s, e);
        long count = saleRepository.countSalesBetween(s, e);
        return new PeriodStats(rev, count);
    }

    public record PeriodStats(BigDecimal revenue, long transactions) {
    }

    public static class ProductSalesRow {
        private final String productCode;
        private final String productName;
        private final String categoryName;
        private int quantitySold;
        private BigDecimal revenue;
        private BigDecimal profit;

        public ProductSalesRow(String productCode, String productName, String categoryName,
                               int quantitySold, BigDecimal revenue, BigDecimal profit) {
            this.productCode = productCode;
            this.productName = productName;
            this.categoryName = categoryName;
            this.quantitySold = quantitySold;
            this.revenue = revenue;
            this.profit = profit;
        }

        public String getProductCode() {
            return productCode;
        }

        public String getProductName() {
            return productName;
        }

        public String getCategoryName() {
            return categoryName;
        }

        public int getQuantitySold() {
            return quantitySold;
        }

        public void setQuantitySold(int quantitySold) {
            this.quantitySold = quantitySold;
        }

        public BigDecimal getRevenue() {
            return revenue;
        }

        public void setRevenue(BigDecimal revenue) {
            this.revenue = revenue;
        }

        public BigDecimal getProfit() {
            return profit;
        }

        public void setProfit(BigDecimal profit) {
            this.profit = profit;
        }
    }

    public record AnalyticsReport(
            LocalDate startDate,
            LocalDate endDate,
            PeriodStats dailyStats,
            PeriodStats weeklyStats,
            PeriodStats monthlyStats,
            PeriodStats yearlyStats,
            BigDecimal totalRevenue,
            BigDecimal totalTax,
            BigDecimal totalProfit,
            long totalTransactions,
            int totalItemsSold,
            BigDecimal averageOrderValue,
            List<ProductSalesRow> productAnalysis,
            List<ProductSalesRow> bestSellingProducts,
            List<String> trendLabels,
            List<BigDecimal> trendRevenue,
            List<Long> trendTransactions,
            List<String> categoryLabels,
            List<BigDecimal> categoryValues,
            List<String> paymentLabels,
            List<BigDecimal> paymentValues,
            List<Long> paymentCounts
    ) {
    }
}
