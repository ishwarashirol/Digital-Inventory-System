package com.inventory.system.service;

import com.inventory.system.model.Product;
import com.inventory.system.model.Sale;
import com.inventory.system.model.SaleItem;
import com.inventory.system.repository.CustomerRepository;
import com.inventory.system.repository.ProductRepository;
import com.inventory.system.repository.SaleItemRepository;
import com.inventory.system.repository.SaleRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final DateTimeFormatter DAY_LABEL_FMT = DateTimeFormatter.ofPattern("dd MMM");
    private static final DateTimeFormatter MONTH_LABEL_FMT = DateTimeFormatter.ofPattern("MMM yyyy");

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;

    public DashboardService(ProductRepository productRepository,
                            CustomerRepository customerRepository,
                            SaleRepository saleRepository,
                            SaleItemRepository saleItemRepository) {
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
    }

    public DashboardSummary getDashboardSummary() {
        LocalDate today = LocalDate.now();
        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime todayEnd = today.atTime(LocalTime.MAX);

        long totalProducts = productRepository.count();
        long totalStockQuantity = productRepository.sumTotalStockQuantity();
        long todaySalesCount = saleRepository.countSalesBetween(todayStart, todayEnd);
        BigDecimal todayRevenue = saleRepository.sumRevenueBetween(todayStart, todayEnd);
        BigDecimal totalRevenue = saleRepository.sumTotalRevenue();
        long lowStockCount = productRepository.countLowAndOutOfStockProducts();
        long outOfStockCount = productRepository.countOutOfStockProducts();
        long totalCustomers = customerRepository.count();

        List<Product> lowStockProducts = productRepository.findLowAndOutOfStockProducts();
        List<Sale> recentSales = saleRepository.findTop8ByOrderBySaleDateDesc();
        List<TopProductStat> bestSellingProducts = computeBestSellingProducts(5);

        // Weekly sales (last 7 days including today)
        LocalDate weekStartDate = today.minusDays(6);
        List<Sale> weekSales = saleRepository.findBySaleDateBetweenOrderBySaleDateAsc(
                weekStartDate.atStartOfDay(), todayEnd);

        Map<LocalDate, BigDecimal> dailyTotals = new LinkedHashMap<>();
        Map<LocalDate, Long> dailyCounts = new LinkedHashMap<>();
        for (int i = 0; i < 7; i++) {
            LocalDate d = weekStartDate.plusDays(i);
            dailyTotals.put(d, BigDecimal.ZERO);
            dailyCounts.put(d, 0L);
        }
        for (Sale s : weekSales) {
            LocalDate d = s.getSaleDate().toLocalDate();
            dailyTotals.computeIfPresent(d, (k, v) -> v.add(s.getTotalAmount()));
            dailyCounts.computeIfPresent(d, (k, v) -> v + 1);
        }

        List<String> weeklyLabels = new ArrayList<>();
        List<BigDecimal> weeklyRevenue = new ArrayList<>();
        List<Long> weeklyCounts = new ArrayList<>();
        dailyTotals.forEach((date, rev) -> {
            weeklyLabels.add(date.format(DAY_LABEL_FMT));
            weeklyRevenue.add(rev);
            weeklyCounts.add(dailyCounts.get(date));
        });

        // Monthly revenue (last 6 months including current month)
        YearMonth currentMonth = YearMonth.now();
        YearMonth startMonth = currentMonth.minusMonths(5);
        List<Sale> monthSales = saleRepository.findBySaleDateBetweenOrderBySaleDateAsc(
                startMonth.atDay(1).atStartOfDay(), currentMonth.atEndOfMonth().atTime(LocalTime.MAX));

        Map<YearMonth, BigDecimal> monthlyTotals = new LinkedHashMap<>();
        for (int i = 0; i < 6; i++) {
            monthlyTotals.put(startMonth.plusMonths(i), BigDecimal.ZERO);
        }
        for (Sale s : monthSales) {
            YearMonth ym = YearMonth.from(s.getSaleDate());
            monthlyTotals.computeIfPresent(ym, (k, v) -> v.add(s.getTotalAmount()));
        }

        List<String> monthlyLabels = new ArrayList<>();
        List<BigDecimal> monthlyRevenue = new ArrayList<>();
        monthlyTotals.forEach((ym, rev) -> {
            monthlyLabels.add(ym.format(MONTH_LABEL_FMT));
            monthlyRevenue.add(rev);
        });

        return new DashboardSummary(
                totalProducts,
                totalStockQuantity,
                todaySalesCount,
                todayRevenue,
                totalRevenue,
                lowStockCount,
                outOfStockCount,
                totalCustomers,
                lowStockProducts,
                recentSales,
                bestSellingProducts,
                weeklyLabels,
                weeklyRevenue,
                weeklyCounts,
                monthlyLabels,
                monthlyRevenue
        );
    }

    private List<TopProductStat> computeBestSellingProducts(int limit) {
        List<SaleItem> allItems = saleItemRepository.findAll();
        Map<String, TopProductStat> map = new LinkedHashMap<>();
        for (SaleItem item : allItems) {
            String key = item.getProductCode() + "|" + item.getProductName();
            TopProductStat stat = map.computeIfAbsent(key, k -> new TopProductStat(
                    item.getProductCode(), item.getProductName(), 0, BigDecimal.ZERO));
            stat.setQuantitySold(stat.getQuantitySold() + item.getQuantity());
            stat.setRevenue(stat.getRevenue().add(item.getLineTotal()));
        }
        return map.values().stream()
                .sorted(Comparator.comparingInt(TopProductStat::getQuantitySold).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    public static class TopProductStat {
        private final String productCode;
        private final String productName;
        private int quantitySold;
        private BigDecimal revenue;

        public TopProductStat(String productCode, String productName, int quantitySold, BigDecimal revenue) {
            this.productCode = productCode;
            this.productName = productName;
            this.quantitySold = quantitySold;
            this.revenue = revenue;
        }

        public String getProductCode() {
            return productCode;
        }

        public String getProductName() {
            return productName;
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
    }

    public record DashboardSummary(
            long totalProducts,
            long totalStockQuantity,
            long todaySalesCount,
            BigDecimal todayRevenue,
            BigDecimal totalRevenue,
            long lowStockCount,
            long outOfStockCount,
            long totalCustomers,
            List<Product> lowStockProducts,
            List<Sale> recentSales,
            List<TopProductStat> bestSellingProducts,
            List<String> weeklyLabels,
            List<BigDecimal> weeklyRevenue,
            List<Long> weeklyCounts,
            List<String> monthlyLabels,
            List<BigDecimal> monthlyRevenue
    ) {
    }
}
