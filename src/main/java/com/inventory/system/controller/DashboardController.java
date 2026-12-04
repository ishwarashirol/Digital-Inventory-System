package com.inventory.system.controller;

import com.inventory.system.service.DashboardService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard")
    public String dashboard(Model model) {
        DashboardService.DashboardSummary summary = dashboardService.getDashboardSummary();
        model.addAttribute("summary", summary);
        model.addAttribute("pageTitle", "Dashboard");
        return "dashboard";
    }
}
