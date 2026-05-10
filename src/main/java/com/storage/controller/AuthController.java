package com.storage.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @Value("${app.admin.username:admin}")
    private String adminUsername;

    @Value("${app.admin.password:admin123}")
    private String adminPassword;

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> credentials) {
        String username = credentials.getOrDefault("username", "");
        String password = credentials.getOrDefault("password", "");
        Map<String, Object> response = new LinkedHashMap<>();
        if (adminUsername.equals(username) && adminPassword.equals(password)) {
            response.put("authenticated", true);
            response.put("username", username);
            return ResponseEntity.ok(response);
        }
        response.put("authenticated", false);
        response.put("message", "Invalid username or password");
        return ResponseEntity.status(401).body(response);
    }
}
