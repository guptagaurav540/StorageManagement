package com.storage.controller;

import com.storage.model.Bill;
import com.storage.model.BillingRequest;
import com.storage.service.BillingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bills")
public class BillingController {
    private final BillingService service;

    public BillingController(BillingService service) {
        this.service = service;
    }

    @GetMapping
    public List<Bill> list() {
        return service.listAll();
    }

    @PostMapping
    public ResponseEntity<Bill> create(@RequestBody BillingRequest request) {
        return ResponseEntity.status(201).body(service.create(request));
    }
}
