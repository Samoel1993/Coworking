
package com.coworking.modules.customer.entity;

import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.UUID;

@Entity
@Table(name = "customers")
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "customer_type", nullable = false, length = 2)
    private CustomerType customerType;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(name = "document_number", nullable = false, length = 14)
    private String documentNumber;

    @Column(length = 254)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(nullable = false)
    private boolean active = true;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected Customer() {
    }

    public Customer(
            CustomerType customerType,
            String fullName,
            String documentNumber,
            String email,
            String phone,
            String notes) {
        this.customerType = customerType;
        this.fullName = fullName.trim();
        this.documentNumber = normalizeDocument(documentNumber);
        this.email = normalizeEmail(email);
        this.phone = phone;
        this.notes = notes;
        this.active = true;
    }

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }

    private static String normalizeDocument(String document) {
        if (document == null) {
            return null;
        }

        return document.replaceAll("\\D", "");
    }

    private static String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }

    public UUID getId() {
        return id;
    }

    public CustomerType getCustomerType() {
        return customerType;
    }

    public String getFullName() {
        return fullName;
    }

    public String getDocumentNumber() {
        return documentNumber;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public boolean isActive() {
        return active;
    }

    public String getNotes() {
        return notes;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void update(
            CustomerType customerType,
            String fullName,
            String documentNumber,
            String email,
            String phone,
            String notes) {
        this.customerType = customerType;
        this.fullName = fullName.trim();
        this.documentNumber = normalizeDocument(documentNumber);
        this.email = normalizeEmail(email);
        this.phone = phone;
        this.notes = notes;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
