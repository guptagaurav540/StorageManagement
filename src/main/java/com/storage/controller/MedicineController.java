package com.storage.controller;

import com.storage.model.Medicine;
import com.storage.service.MedicineService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import javax.validation.constraints.Min;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/medicines")
@Validated
public class MedicineController {
    private final MedicineService service;

    public MedicineController(MedicineService service) {
        this.service = service;
    }

    @GetMapping
    public List<Medicine> list() {
        return service.listAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Medicine> get(@PathVariable Long id) {
        return service.get(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Medicine> create(@Valid @RequestBody Medicine m) {
        return ResponseEntity.status(201).body(service.save(m));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Medicine> update(@PathVariable Long id, @Valid @RequestBody Medicine m) {
        return service.get(id).map(existing -> {
            existing.setName(m.getName());
            existing.setCategory(m.getCategory());
            existing.setBatchNumber(m.getBatchNumber());
            existing.setExpiryDate(m.getExpiryDate());
            existing.setQuantity(m.getQuantity());
            existing.setSupplier(m.getSupplier());
            existing.setStorageLocation(m.getStorageLocation());
            existing.setPrice(m.getPrice());
            return ResponseEntity.ok(service.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        return service.get(id).map(existing -> {
            service.delete(id);
            return ResponseEntity.noContent().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/search")
    public List<Medicine> search(@RequestParam("q") String q) {
        return service.searchByName(q);
    }

    @GetMapping("/lowstock")
    public List<Medicine> lowStock(@RequestParam(value = "threshold", defaultValue = "10") @Min(0) int threshold) {
        return service.lowStock(threshold);
    }

    @GetMapping("/nearexpiry")
    public List<Medicine> nearExpiry(@RequestParam("before") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate before) {
        return service.nearExpiry(before);
    }

    @GetMapping("/backup")
    public ResponseEntity<String> backupCsv() {
        String csv = service.exportCsv();
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=medicines_backup.csv");
        return ResponseEntity.ok().headers(headers).contentType(MediaType.valueOf("text/csv")).body(csv);
    }
}

