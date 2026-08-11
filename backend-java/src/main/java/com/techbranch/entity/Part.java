package com.techbranch.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "parts")
@Getter
@Setter
@NoArgsConstructor
public class Part {

  @Id
  private String id;

  @Column(nullable = false)
  private String name;

  private String sku;
  private String category;

  @Column(name = "quantity_in_stock", nullable = false)
  private Integer quantityInStock = 0;

  @Column(name = "reorder_level")
  private Integer reorderLevel = 5;

  @Column(name = "unit_cost")
  private BigDecimal unitCost = BigDecimal.ZERO;

  private String supplier;
  private String notes;

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "part_usage_log", joinColumns = @JoinColumn(name = "part_id"))
  @OrderColumn(name = "order_index")
  private List<PartUsage> usageLog = new ArrayList<>();

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;
}
