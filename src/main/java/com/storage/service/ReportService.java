package com.storage.service;

import com.storage.model.Bill;
import com.storage.model.Medicine;
import com.storage.repository.BillRepository;
import com.storage.repository.CustomerRepository;
import com.storage.repository.MedicineRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {
    private static final int LOW_STOCK_THRESHOLD = 10;

    private final MedicineRepository medicineRepo;
    private final CustomerRepository customerRepo;
    private final BillRepository billRepo;

    public ReportService(MedicineRepository medicineRepo, CustomerRepository customerRepo, BillRepository billRepo) {
        this.medicineRepo = medicineRepo;
        this.customerRepo = customerRepo;
        this.billRepo = billRepo;
    }

    public Map<String, Object> summary() {
        List<Medicine> medicines = medicineRepo.findAll();
        List<Bill> bills = billRepo.findAll();
        LocalDate today = LocalDate.now();
        LocalDate nextMonth = today.plusDays(30);

        long lowStock = medicines.stream()
                .filter(m -> number(m.getQuantity()) < LOW_STOCK_THRESHOLD)
                .count();
        long expired = medicines.stream()
                .filter(m -> m.getExpiryDate() != null && m.getExpiryDate().isBefore(today))
                .count();
        long expiringSoon = medicines.stream()
                .filter(m -> m.getExpiryDate() != null
                        && !m.getExpiryDate().isBefore(today)
                        && !m.getExpiryDate().isAfter(nextMonth))
                .count();
        double inventoryValue = medicines.stream()
                .mapToDouble(m -> number(m.getQuantity()) * number(m.getPrice()))
                .sum();
        double revenue = bills.stream()
                .mapToDouble(b -> b.getTotalAmount() == null ? 0.0 : b.getTotalAmount())
                .sum();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("medicineCount", medicines.size());
        report.put("customerCount", customerRepo.count());
        report.put("billCount", bills.size());
        report.put("lowStockCount", lowStock);
        report.put("expiredCount", expired);
        report.put("expiringSoonCount", expiringSoon);
        report.put("inventoryValue", inventoryValue);
        report.put("totalRevenue", revenue);
        report.put("lowStockItems", medicines.stream()
                .filter(m -> number(m.getQuantity()) < LOW_STOCK_THRESHOLD)
                .toList());
        report.put("expiringSoonItems", medicines.stream()
                .filter(m -> m.getExpiryDate() != null
                        && !m.getExpiryDate().isBefore(today)
                        && !m.getExpiryDate().isAfter(nextMonth))
                .toList());
        report.put("recentBills", billRepo.findTop20ByOrderByBilledAtDesc());
        return report;
    }

    private int number(Integer value) {
        return value == null ? 0 : value;
    }

    private double number(Double value) {
        return value == null ? 0.0 : value;
    }
}
