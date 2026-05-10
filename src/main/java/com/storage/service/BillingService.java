package com.storage.service;

import com.storage.model.Bill;
import com.storage.model.BillItem;
import com.storage.model.BillingRequest;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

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

    public Bill create(BillingRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Bill details are required");
        }
        List<BillItem> items = normalizeItems(request);
        Map<Long, Integer> requestedByMedicine = new LinkedHashMap<>();
        items.forEach(item -> requestedByMedicine.merge(item.getMedicineId(), item.getQuantity(), Integer::sum));

        List<Medicine> medicines = requestedByMedicine.keySet().stream()
                .map(id -> medicineRepo.findById(id)
                        .orElseThrow(() -> new IllegalArgumentException("Medicine not found")))
                .toList();

        for (Medicine medicine : medicines) {
            int requested = requestedByMedicine.get(medicine.getId());
            int available = medicine.getQuantity() == null ? 0 : medicine.getQuantity();
            if (requested > available) {
                throw new IllegalArgumentException("Insufficient stock for " + medicine.getName()
                        + ". Available quantity: " + available);
            }
        }

        double totalAmount = 0.0;
        int totalQuantity = 0;
        for (Medicine medicine : medicines) {
            int requested = requestedByMedicine.get(medicine.getId());
            medicine.setQuantity((medicine.getQuantity() == null ? 0 : medicine.getQuantity()) - requested);
            medicineRepo.save(medicine);
            totalAmount += number(medicine.getPrice()) * requested;
            totalQuantity += requested;
        }

        Bill bill = new Bill();
        bill.setCustomerId(request.getCustomerId());
        bill.setMedicineId(items.get(0).getMedicineId());
        bill.setMedicineName(medicines.stream()
                .map(medicine -> medicine.getName() + " x " + requestedByMedicine.get(medicine.getId()))
                .collect(Collectors.joining(", ")));
        bill.setQuantity(totalQuantity);
        bill.setUnitPrice(totalQuantity == 0 ? 0.0 : round(totalAmount / totalQuantity));
        bill.setTotalAmount(round(totalAmount));
        bill.setPaymentMethod(defaultText(request.getPaymentMethod(), "Cash"));
        bill.setPaymentStatus(defaultText(request.getPaymentStatus(), "Paid"));
        bill.setBilledAt(LocalDateTime.now());

        if (request.getCustomerId() != null) {
            Customer customer = customerRepo.findById(request.getCustomerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
            bill.setCustomerName(customer.getName());
        } else {
            bill.setCustomerName(defaultText(request.getCustomerName(), "Walk-in Customer"));
        }

        return billRepo.save(bill);
    }

    private List<BillItem> normalizeItems(BillingRequest request) {
        List<BillItem> items = request.getItems();
        if ((items == null || items.isEmpty()) && request.getMedicineId() != null) {
            BillItem item = new BillItem();
            item.setMedicineId(request.getMedicineId());
            item.setQuantity(request.getQuantity());
            items = List.of(item);
        }
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("At least one medicine is required");
        }
        for (BillItem item : items) {
            if (item.getMedicineId() == null) {
                throw new IllegalArgumentException("Medicine is required");
            }
            if (item.getQuantity() == null || item.getQuantity() < 1) {
                throw new IllegalArgumentException("Billing quantity must be at least 1");
            }
        }
        return items;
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
