package com.inventory.system.service;

import com.inventory.system.model.Customer;
import com.inventory.system.model.Sale;
import com.inventory.system.repository.CustomerRepository;
import com.inventory.system.repository.SaleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;

    public CustomerService(CustomerRepository customerRepository, SaleRepository saleRepository) {
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
    }

    public List<Customer> findAll() {
        return customerRepository.findAllByOrderByFullNameAsc();
    }

    public List<Customer> searchCustomers(String keyword) {
        return customerRepository.searchCustomers(keyword != null ? keyword.trim() : "");
    }

    public Customer findById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found with ID: " + id));
    }

    @Transactional
    public Customer createCustomer(Customer customer) {
        customer.setFullName(customer.getFullName().trim());
        customer.setPhoneNumber(customer.getPhoneNumber().trim());
        customer.setEmail(customer.getEmail() != null ? customer.getEmail().trim() : "");
        customer.setAddress(customer.getAddress() != null ? customer.getAddress().trim() : "");

        if (customer.getCustomerCode() == null || customer.getCustomerCode().isBlank()) {
            long seq = customerRepository.count() + 1001;
            customer.setCustomerCode("CUST-" + seq);
        } else {
            customer.setCustomerCode(customer.getCustomerCode().trim().toUpperCase());
        }

        return customerRepository.save(customer);
    }

    @Transactional
    public Customer updateCustomer(Long id, Customer updated) {
        Customer existing = findById(id);
        existing.setFullName(updated.getFullName().trim());
        existing.setPhoneNumber(updated.getPhoneNumber().trim());
        existing.setEmail(updated.getEmail() != null ? updated.getEmail().trim() : "");
        existing.setAddress(updated.getAddress() != null ? updated.getAddress().trim() : "");
        return customerRepository.save(existing);
    }

    @Transactional
    public void deleteCustomer(Long id) {
        Customer existing = findById(id);
        if (saleRepository.existsByCustomerId(id)) {
            throw new IllegalStateException("Cannot delete customer '" + existing.getFullName()
                    + "' because they have recorded sales invoices.");
        }
        customerRepository.delete(existing);
    }

    public List<Sale> getPurchaseHistory(Long customerId) {
        return saleRepository.findByCustomerIdOrderBySaleDateDesc(customerId);
    }

    public Map<Long, Long> getOrderCountByCustomer() {
        Map<Long, Long> counts = new HashMap<>();
        for (Sale sale : saleRepository.findAll()) {
            if (sale.getCustomer() != null) {
                counts.merge(sale.getCustomer().getId(), 1L, Long::sum);
            }
        }
        return counts;
    }

    public Map<Long, BigDecimal> getTotalSpentByCustomer() {
        Map<Long, BigDecimal> totals = new HashMap<>();
        for (Sale sale : saleRepository.findAll()) {
            if (sale.getCustomer() != null) {
                totals.merge(sale.getCustomer().getId(), sale.getTotalAmount(), BigDecimal::add);
            }
        }
        return totals;
    }
}
