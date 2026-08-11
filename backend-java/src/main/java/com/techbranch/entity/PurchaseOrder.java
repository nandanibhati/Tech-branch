package com.techbranch.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "purchase_orders")
@Getter
@Setter
@NoArgsConstructor
public class PurchaseOrder {

  @Id
  private String id;

  @Column(name = "po_number", nullable = false)
  private String poNumber;

  @Column(nullable = false)
  private String supplier;

  @Column(nullable = false)
  private String status = "pending";

  @Column(name = "order_date", nullable = false)
  private String orderDate;

  @Column(name = "expected_date")
  private String expectedDate;

  @Column(name = "received_date")
  private String receivedDate;

  @Column(name = "expected_quantity")
  private Integer expectedQuantity = 1;

  @Column(name = "expected_cost")
  private BigDecimal expectedCost = BigDecimal.ZERO;

  private String notes;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;
}
