package com.storage.service;

import com.storage.model.Medicine;
import com.storage.repository.MedicineRepository;
import org.springframework.stereotype.Service;

import java.io.StringWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class MedicineService {
    private final MedicineRepository repo;

    public MedicineService(MedicineRepository repo) {
        this.repo = repo;
    }

    public Medicine save(Medicine m) {
        normalize(m);
        return repo.save(m);
    }

    public Optional<Medicine> get(Long id) { return repo.findById(id); }

    public List<Medicine> listAll() {
        return repo.findAll().stream()
                .sorted(Comparator.comparing(Medicine::getName,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
    }

    public void delete(Long id) { repo.deleteById(id); }

    public List<Medicine> searchByName(String q) {
        return repo.findByNameContainingIgnoreCase(q == null ? "" : q.trim());
    }

    public List<Medicine> lowStock(int threshold) {
        return repo.findByQuantityLessThan(threshold);
    }

    public List<Medicine> nearExpiry(LocalDate beforeDate) {
        return repo.findByExpiryDateIsNotNullAndExpiryDateLessThanEqual(beforeDate);
    }

    public String exportCsv() {
        List<Medicine> all = repo.findAll();
        StringWriter sw = new StringWriter();
        sw.append("id,name,category,batch,expiry,quantity,supplier,location,price\n");
        for (Medicine m : all) {
            sw.append(String.format(Locale.ROOT, "%d,%s,%s,%s,%s,%d,%s,%s,%.2f\n",
                    m.getId(), csv(m.getName()), csv(m.getCategory()), csv(m.getBatchNumber()),
                    m.getExpiryDate(), number(m.getQuantity()), csv(m.getSupplier()),
                    csv(m.getStorageLocation()), number(m.getPrice())));
        }
        return sw.toString();
    }

    private void normalize(Medicine m) {
        m.setName(trim(m.getName()));
        m.setCategory(trim(m.getCategory()));
        m.setBatchNumber(trim(m.getBatchNumber()));
        m.setSupplier(trim(m.getSupplier()));
        m.setStorageLocation(trim(m.getStorageLocation()));
        m.setQuantity(m.getQuantity() == null ? 0 : m.getQuantity());
        m.setPrice(m.getPrice() == null ? 0.0 : BigDecimal.valueOf(m.getPrice())
                .setScale(2, RoundingMode.HALF_UP)
                .doubleValue());
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }

    private String csv(String value) {
        if (value == null) {
            return "";
        }
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }

    private int number(Integer value) {
        return value == null ? 0 : value;
    }

    private double number(Double value) {
        return value == null ? 0.0 : value;
    }
}

