package com.storage.config;

import com.storage.model.Medicine;
import com.storage.repository.MedicineRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class DataLoader implements CommandLineRunner {
    private final MedicineRepository repo;

    public DataLoader(MedicineRepository repo) { this.repo = repo; }

    @Override
    public void run(String... args) throws Exception {
        if (repo.count() == 0) {
            repo.save(new Medicine("Paracetamol", "BATCH001", LocalDate.now().plusMonths(18), 200, "ACME Pharma", 0.50));
            repo.save(new Medicine("Amoxicillin", "BATCH002", LocalDate.now().plusMonths(6), 50, "HealthCorp", 1.25));
            repo.save(new Medicine("Cough Syrup", "BATCH003", LocalDate.now().plusMonths(12), 30, "SyrupMakers", 3.75));
            repo.findAll().forEach(medicine -> {
                if (medicine.getCategory() == null) {
                    medicine.setCategory("General");
                }
                if (medicine.getStorageLocation() == null) {
                    medicine.setStorageLocation("Main Rack");
                }
                repo.save(medicine);
            });
        }
    }
}

