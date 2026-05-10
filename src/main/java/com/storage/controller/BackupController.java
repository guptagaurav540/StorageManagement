package com.storage.controller;

import com.storage.repository.BillRepository;
import com.storage.repository.CustomerRepository;
import com.storage.repository.MedicineRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/backup")
public class BackupController {
    private final MedicineRepository medicineRepo;
    private final CustomerRepository customerRepo;
    private final BillRepository billRepo;

    public BackupController(MedicineRepository medicineRepo, CustomerRepository customerRepo, BillRepository billRepo) {
        this.medicineRepo = medicineRepo;
        this.customerRepo = customerRepo;
        this.billRepo = billRepo;
    }

    @GetMapping("/all")
    public Map<String, Object> backupAll() {
        Map<String, Object> backup = new LinkedHashMap<>();
        backup.put("createdAt", LocalDateTime.now());
        backup.put("medicines", medicineRepo.findAll());
        backup.put("customers", customerRepo.findAll());
        backup.put("bills", billRepo.findAll());
        return backup;
    }
}
