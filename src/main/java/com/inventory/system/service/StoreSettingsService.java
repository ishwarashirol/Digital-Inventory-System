package com.inventory.system.service;

import com.inventory.system.model.StoreSettings;
import com.inventory.system.repository.StoreSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StoreSettingsService {

    private final StoreSettingsRepository settingsRepository;

    public StoreSettingsService(StoreSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    @Transactional
    public StoreSettings getSettings() {
        return settingsRepository.findById(1L).orElseGet(() -> {
            StoreSettings defaults = new StoreSettings();
            defaults.setId(1L);
            return settingsRepository.save(defaults);
        });
    }

    @Transactional
    public StoreSettings updateSettings(StoreSettings updated) {
        StoreSettings existing = getSettings();
        existing.setStoreName(updated.getStoreName().trim());
        existing.setTagline(updated.getTagline() != null ? updated.getTagline().trim() : "");
        existing.setAddress(updated.getAddress() != null ? updated.getAddress().trim() : "");
        existing.setPhone(updated.getPhone() != null ? updated.getPhone().trim() : "");
        existing.setEmail(updated.getEmail() != null ? updated.getEmail().trim() : "");
        existing.setTaxId(updated.getTaxId() != null ? updated.getTaxId().trim() : "");
        existing.setDefaultTaxRate(updated.getDefaultTaxRate());
        existing.setCurrencySymbol(updated.getCurrencySymbol().trim());
        return settingsRepository.save(existing);
    }
}
