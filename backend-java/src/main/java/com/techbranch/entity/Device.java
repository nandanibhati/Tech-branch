package com.techbranch.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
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
@Table(name = "devices")
@Getter
@Setter
@NoArgsConstructor
public class Device {

  @Id
  private String id;

  @Column(nullable = false)
  private String sku;

  @Column(nullable = false, unique = true)
  private String imei;

  @Column(name = "batch_no")
  private String batchNo;

  @Column(name = "purchase_order_id")
  private String purchaseOrderId;

  @Column(name = "entered_by")
  private String enteredBy;

  @Column(name = "data_wipe_status", nullable = false)
  private String dataWipeStatus;

  @Column(name = "data_wipe_deadline")
  private String dataWipeDeadline;

  @Column(name = "data_wipe_date")
  private String dataWipeDate;

  @Column(name = "data_wipe_notes")
  private String dataWipeNotes;

  @Column(nullable = false)
  private String manufacturer;

  @Column(nullable = false)
  private String model;

  private String capacity;
  private String colour;

  @Column(name = "battery_health")
  private Integer batteryHealth;

  private Integer quantity = 1;

  @Column(name = "purchase_price")
  private BigDecimal purchasePrice = BigDecimal.ZERO;

  @Column(name = "additional_cost")
  private BigDecimal additionalCost = BigDecimal.ZERO;

  private String supplier;

  @Column(name = "purchase_date")
  private String purchaseDate;

  @Column(name = "fault_mentioned")
  private String faultMentioned;

  @Column(name = "fault_identified")
  private String faultIdentified;

  @Column(name = "further_notes")
  private String furtherNotes;

  private String action;

  @Embedded
  private Grade grade;

  // Hibernate's default for @Embedded is to leave the field itself null (not an instance with
  // null members) when every mapped column is null — e.g. a device inserted without ever
  // setting a grade. That surfaces as `grade: null` in the API response, and the frontend
  // treats grade as always present (see Device.grade in device.ts), so `d.grade.screen`
  // crashes the dashboard. Overriding the Lombok-generated getter keeps every caller's
  // "grade always has an object" assumption true without touching the entity's persisted
  // state or every read site individually.
  public Grade getGrade() {
    return grade != null ? grade : new Grade();
  }

  @Column(nullable = false)
  private String status = "intake";

  // Whether this device shows up on the wholesaler-facing view (a completely separate,
  // restricted read — see WholesaleController/WholesaleDeviceView). Defaults false; the
  // frontend flips it true automatically the moment a device becomes Ready to List/Listed,
  // with a manual override so staff can still hide a specific one from wholesalers.
  @Column(name = "wholesale_visible", nullable = false)
  private boolean wholesaleVisible = false;

  // A separate, staff-set selling price for the wholesale channel — not purchasePrice
  // (internal cost, never shown to a wholesaler) and not salePrice (the actual retail sale
  // once sold). Optional: unset until a staff member fills it in for a specific device.
  @Column(name = "wholesale_price")
  private BigDecimal wholesalePrice;

  @Column(name = "icloud_status")
  private String icloudStatus = "UNLOCKED";

  private String warranty = "Out of Warranty";

  @Column(name = "assigned_technician")
  private String assignedTechnician;

  @Column(name = "repair_parts_cost")
  private BigDecimal repairPartsCost = BigDecimal.ZERO;

  @Column(name = "repair_labour_cost")
  private BigDecimal repairLabourCost = BigDecimal.ZERO;

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "device_parts_used", joinColumns = @JoinColumn(name = "device_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> partsUsed = new ArrayList<>();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "device_repair_timeline", joinColumns = @JoinColumn(name = "device_id"))
  @OrderColumn(name = "order_index")
  private List<RepairTimelineEvent> repairTimeline = new ArrayList<>();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "device_qc_checklist", joinColumns = @JoinColumn(name = "device_id"))
  @OrderColumn(name = "order_index")
  private List<QcChecklistItem> qcChecklist = new ArrayList<>();

  @Column(name = "qc_result")
  private String qcResult = "Pending";

  @Column(name = "qc_notes")
  private String qcNotes;

  @Column(name = "ebay_listing_id")
  private String ebayListingId;

  @Column(name = "ebay_listing_url")
  private String ebayListingUrl;

  @Column(name = "date_listed")
  private String dateListed;

  @Column(name = "date_sold")
  private String dateSold;

  @Column(name = "sale_price")
  private BigDecimal salePrice;

  @Column(name = "sold_to")
  private String soldTo;

  @Column(name = "customer_name")
  private String customerName;

  @Column(name = "tracking_number")
  private String trackingNumber;

  @Column(name = "return_details")
  private String returnDetails;

  @Column(name = "image_url")
  private String imageUrl;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;
}
