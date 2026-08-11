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
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
public class Order {

  @Id
  private String id;

  @Column(nullable = false)
  private String site;

  @Column(name = "order_id", nullable = false)
  private String orderId;

  private String sku;
  private String product;
  private String date;

  private Integer quantity = 1;

  @Column(name = "cost_price")
  private BigDecimal costPrice = BigDecimal.ZERO;

  @Column(name = "selling_price")
  private BigDecimal sellingPrice = BigDecimal.ZERO;

  @Column(name = "ebay_fee")
  private BigDecimal ebayFee = BigDecimal.ZERO;

  @Column(name = "ad_fee")
  private BigDecimal adFee = BigDecimal.ZERO;

  @Column(name = "delivery_cost")
  private BigDecimal deliveryCost = BigDecimal.ZERO;

  private BigDecimal revenue = BigDecimal.ZERO;
  private BigDecimal profit = BigDecimal.ZERO;
  private BigDecimal margin = BigDecimal.ZERO;

  @Column(nullable = false)
  private String status = "Pending";

  @Column(name = "courier_scanned")
  private String courierScanned = "No";

  @Column(name = "tracking_no")
  private String trackingNo;

  private String notes;

  @Column(name = "employee_name")
  private String employeeName;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;
}
