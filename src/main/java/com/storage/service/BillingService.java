package com.storage.service;

import com.storage.model.Bill;
import com.storage.model.Customer;
import com.storage.model.Medicine;
import com.storage.repository.BillRepository;
import com.storage.repository.CustomerRepository;
import com.storage.repository.MedicineRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
public class BillingService {
    private final BillRepository billRepo;
    private final MedicineRepository medicineRepo;
    private final CustomerRepository customerRepo;

    public BillingService(BillRepository billRepo, MedicineRepository medicineRepo, CustomerRepository customerRepo) {
        this.billRepo = billRepo;
        this.medicineRepo = medicineRepo;
        this.customerRepo = customerRepo;
    }

    public List<Bill> listAll() {
        return billRepo.findAll().stream()
                .sorted(Comparator.comparing(Bill::getBilledAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    public Bill create(Bill bill) {
        Medicine medicine = medicineRepo.findById(bill.getMedicineId())
                .orElseThrow(() -> new IllegalArgumentException("Medicine not found"));

        int requested = bill.getQuantity() == null ? 0 : bill.getQuantity();
        int available = medicine.getQuantity() == null ? 0 : medicine.getQuantity();
        if (requested < 1) {
            throw new IllegalArgumentException("Billing quantity must be at least 1");
        }
        if (requested > available) {
            throw new IllegalArgumentException("Insufficient stock. Available quantity: " + available);
        }

        medicine.setQuantity(available - requested);
        medicineRepo.save(medicine);

        bill.setMedicineName(medicine.getName());
        bill.setUnitPrice(number(medicine.getPrice()));
        bill.setTotalAmount(round(number(medicine.getPrice()) * requested));
        bill.setPaymentMethod(trim(bill.getPaymentMethod()));
        bill.setPaymentStatus(defaultText(bill.getPaymentStatus(), "Paid"));
        bill.setBilledAt(LocalDateTime.now());

        if (bill.getCustomerId() != null) {
            Customer customer = customerRepo.findById(bill.getCustomerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
            bill.setCustomerName(customer.getName());
        } else {
            bill.setCustomerName(defaultText(bill.getCustomerName(), "Walk-in Customer"));
        }

        return billRepo.save(bill);
    }

    public List<Bill> latestBills() {
        return billRepo.findTop20ByOrderByBilledAtDesc();
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }

    private String defaultText(String value, String fallback) {
        String trimmed = trim(value);
        return trimmed == null || trimmed.isEmpty() ? fallback : trimmed;
    }

    private double number(Double value) {
        return value == null ? 0.0 : value;
    }

    private double round(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
