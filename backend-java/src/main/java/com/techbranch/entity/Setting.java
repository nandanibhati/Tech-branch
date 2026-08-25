package com.techbranch.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "settings")
@Getter
@Setter
@NoArgsConstructor
public class Setting {

  public static final String SINGLETON_ID = "singleton";

  @Id
  private String id = SINGLETON_ID;

  @Column(name = "company_name")
  private String companyName = "Tech Branch";

  @Column(name = "support_email")
  private String supportEmail;

  @Column(name = "support_phone")
  private String supportPhone;

  private String address;

  private String currency = "GBP";

  @Column(name = "date_format")
  private String dateFormat = "DD/MM/YYYY";

  @Column(name = "default_warranty")
  private String defaultWarranty = "Out of Warranty";

  @Column(name = "low_stock_threshold")
  private Integer lowStockThreshold = 3;

  @Column(name = "data_wipe_deadline_days")
  private Integer dataWipeDeadlineDays = 3;

  @Column(name = "notify_low_stock")
  private Boolean notifyLowStock = true;

  @Column(name = "notify_qc_failures")
  private Boolean notifyQcFailures = true;

  @Column(name = "notify_icloud_locked")
  private Boolean notifyIcloudLocked = true;

  @Column(name = "notify_dwf_overdue")
  private Boolean notifyDwfOverdue = true;

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_technicians", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> technicians = new ArrayList<>(List.of("Adam Kowalski", "Callum Reed", "Priya Shah", "Dan Whitfield"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_suppliers", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> suppliers = new ArrayList<>(List.of(
      "CellXchange Wholesale Ltd", "Mobile Traders UK Ltd", "Recommerce Partners Ltd",
      "PhoneCycle Bulk Imports", "Nationwide Handset Auctions"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_sold_to_channels", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> soldToChannels = new ArrayList<>(List.of(
      "eBay", "Back Market", "Facebook Marketplace", "Trade Shopkeeper", "Private Customer"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_template_categories", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> templateCategories = new ArrayList<>(List.of("General", "Customer Reply", "Refund", "Listing"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_employee_roles", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> employeeRoles = new ArrayList<>(List.of("Technician", "Sales", "Warehouse", "Admin"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_task_categories", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> taskCategories = new ArrayList<>(List.of("General", "Reminders", "Deadlines", "eBay", "Other"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_qc_checklist_labels", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> qcChecklistLabels = new ArrayList<>(List.of(
      "Powers on & boots to home screen",
      "Screen / digitiser fully functional",
      "Battery health above 80%",
      "Cameras (front & rear) functional",
      "Speaker, mic & earpiece functional",
      "Charging port & wireless charging test",
      "Buttons & biometrics (Face/Touch ID)",
      "iCloud / Google account fully removed",
      "Factory reset & data wipe confirmed",
      "Cosmetic grading matches listing"));

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_hidden_statuses", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> hiddenStatuses = new ArrayList<>();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_status_labels", joinColumns = @JoinColumn(name = "setting_id"))
  @MapKeyColumn(name = "key")
  @Column(name = "value")
  private Map<String, String> statusLabels = new LinkedHashMap<>();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_hidden_grades", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> hiddenGrades = new ArrayList<>();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_hidden_data_wipe_statuses", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> hiddenDataWipeStatuses = new ArrayList<>();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "settings_hidden_warranty_statuses", joinColumns = @JoinColumn(name = "setting_id"))
  @OrderColumn(name = "order_index")
  @Column(name = "value")
  private List<String> hiddenWarrantyStatuses = new ArrayList<>();

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;
}
