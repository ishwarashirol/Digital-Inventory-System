package com.inventory.system.controller;

import com.inventory.system.service.AnalyticsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.LocalDate;

@Controller
@RequestMapping("/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping
    public String analyticsPage(@RequestParam(required = false) String range,
                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
                                Model model) {
        LocalDate today = LocalDate.now();
        String activeRange = (range != null && !range.isBlank()) ? range.toLowerCase() : "monthly";

        if (startDate == null || endDate == null) {
            switch (activeRange) {
                case "daily" -> {
                    startDate = today;
                    endDate = today;
                }
                case "weekly" -> {
                    startDate = today.minusDays(6);
                    endDate = today;
                }
                case "yearly" -> {
                    startDate = today.withDayOfYear(1);
                    endDate = today;
                }
                default -> {
                    activeRange = "monthly";
                    startDate = today.minusDays(29);
                    endDate = today;
                }
            }
        } else {
            activeRange = "custom";
        }

        AnalyticsService.AnalyticsReport report = analyticsService.generateReport(startDate, endDate);
        model.addAttribute("report", report);
        model.addAttribute("activeRange", activeRange);
        model.addAttribute("pageTitle", "Analytics & Reports");
        return "analytics";
    }
}
