package com.storage.service;

import com.storage.model.Customer;
import com.storage.repository.CustomerRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class CustomerService {
    private final CustomerRepository repo;

    public CustomerService(CustomerRepository repo) {
        this.repo = repo;
    }

    public List<Customer> listAll() {
        return repo.findAll().stream()
                .sorted(Comparator.comparing(Customer::getName,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
    }

    public Optional<Customer> get(Long id) {
        return repo.findById(id);
    }

    public Customer save(Customer customer) {
        normalize(customer);
        return repo.save(customer);
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }

    public List<Customer> searchByName(String q) {
        return repo.findByNameContainingIgnoreCase(q == null ? "" : q.trim());
    }

    private void normalize(Customer customer) {
        customer.setName(trim(customer.getName()));
        customer.setPhone(trim(customer.getPhone()));
        customer.setEmail(trim(customer.getEmail()));
        customer.setAddress(trim(customer.getAddress()));
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }
}
