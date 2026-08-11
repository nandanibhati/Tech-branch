package com.techbranch.startup;

import com.techbranch.entity.Device;
import com.techbranch.entity.Grade;
import com.techbranch.entity.QcChecklistItem;
import com.techbranch.entity.RepairTimelineEvent;
import com.techbranch.repository.DeviceRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Direct port of backend/scripts/seed.js's deterministic device-catalog generator
 * (same mulberry32 PRNG, batches, weights) so local/demo environments start with the
 * same-shaped dataset the Node backend did. Opt-in via SEED_DEMO_DATA=true, and only
 * runs when the devices table is empty — same "skip if already seeded" guard.
 */
@Component
@Order(10)
public class DemoDataSeeder implements ApplicationRunner {

  private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
  private static final DateTimeFormatter ISO_DATE = DateTimeFormatter.ISO_LOCAL_DATE;
  private static final LocalDate SEED_EPOCH = LocalDate.parse("2026-08-05");

  private final DeviceRepository deviceRepository;
  private final boolean enabled;

  public DemoDataSeeder(DeviceRepository deviceRepository, @Value("${app.seed.demo-data}") boolean enabled) {
    this.deviceRepository = deviceRepository;
    this.enabled = enabled;
  }

  private record Catalog(List<String> models, List<String> capacities) {}

  // LinkedHashMap (not Map.of) so key order is deterministic and matches the JS object's
  // insertion order (APPLE, SAMSUNG, GOOGLE, DORO) — the PRNG sequence depends on it.
  private static final Map<String, Catalog> CATALOG = new LinkedHashMap<>();
  private static final List<String> MANUFACTURERS;

  static {
    CATALOG.put("APPLE", new Catalog(
        List.of("IPHONE 12 64GB", "IPHONE 12 128GB", "IPHONE 12 MINI 64GB", "IPHONE 13 128GB",
            "IPHONE 13 PRO 128GB", "IPHONE 14 128GB", "IPHONE SE 2022 64GB", "IPHONE 15 128GB"),
        List.of("64gb", "128gb", "256gb")));
    CATALOG.put("SAMSUNG", new Catalog(
        List.of("SM-G991F/DS S21 5G 128GB", "SM-G996B S21+ 5G 128GB", "SM-S911B S23+ 256GB",
            "SM-S921B S24 128GB", "SM-A236B/DSN A23 64GB", "SM-A356U1 A35 5G 128GB",
            "SM-F741B Z Flip6 5G 256GB", "SM-F956B Z Fold6 5G 256GB"),
        List.of("64gb", "128gb", "256gb")));
    CATALOG.put("GOOGLE", new Catalog(
        List.of("XT2451-3 RAZR 50 512GB", "PIXEL 7A 5G 128GB", "PIXEL 8 128GB", "PIXEL 8 PRO 256GB"),
        List.of("128gb", "256gb", "512gb")));
    CATALOG.put("DORO", new Catalog(List.of("8100 32GB", "6060 4GB"), List.of("4gb", "32gb")));
    MANUFACTURERS = List.copyOf(CATALOG.keySet());
  }

  private static final List<String> COLOURS =
      List.of("Black", "White", "Blue", "Green", "Graphite", "Silver", "Midnight", "Lavender");

  private static final List<String> FAULTS = List.of(
      "Touch Screen Faulty", "No Power Up", "No Image - Broken Glass/ LCD", "Water Damage",
      "Battery Faulty", "Software Issues", "Pin/ Lock Code", "Not Charging", "Camera Fault", "Speaker/Mic Fault");

  private static final List<String> FURTHER_NOTES = List.of(
      "Needs LCD", "Needs Battery", "Wrong IMEI", "FRP", "Fixed Ready for Data Wipe",
      "Google account", "Screen protector cracked only", "Minor cosmetic marks on frame", "", "");

  private record Technician(String name) {}

  private static final List<Technician> TECHNICIANS =
      List.of(new Technician("Adam Kowalski"), new Technician("Callum Reed"), new Technician("Priya Shah"), new Technician("Dan Whitfield"));

  private static final List<String> SUPPLIERS = List.of(
      "CellXchange Wholesale Ltd", "Mobile Traders UK Ltd", "Recommerce Partners Ltd",
      "PhoneCycle Bulk Imports", "Nationwide Handset Auctions");

  private static final List<String> SOLD_TO_CHANNELS =
      List.of("eBay", "Back Market", "Facebook Marketplace", "Trade Shopkeeper", "Private Customer");

  private static final List<String> GRADES = List.of("A", "B", "C", "D", "E");

  private static final List<String> QC_CHECKLIST_LABELS = List.of(
      "Powers on & boots to home screen", "Screen / digitiser fully functional", "Battery health above 80%",
      "Cameras (front & rear) functional", "Speaker, mic & earpiece functional",
      "Charging port & wireless charging test", "Buttons & biometrics (Face/Touch ID)",
      "iCloud / Google account fully removed", "Factory reset & data wipe confirmed", "Cosmetic grading matches listing");

  private record StatusWeight(String status, int weight) {}

  private static final List<StatusWeight> STATUS_PLAN = List.of(
      new StatusWeight("intake", 6), new StatusWeight("testing", 8), new StatusWeight("awaiting_repair", 7),
      new StatusWeight("in_repair", 10), new StatusWeight("ready_for_data_wipe", 6), new StatusWeight("ready_for_qc", 6),
      new StatusWeight("qc_failed", 3), new StatusWeight("ready_to_list", 8), new StatusWeight("ready_to_restock", 4),
      new StatusWeight("listed", 12), new StatusWeight("sold", 20), new StatusWeight("returned", 3),
      new StatusWeight("parts_only", 4));

  private record Batch(String code, String batchNo, int offset, int count) {}

  private static final List<Batch> BATCHES = List.of(
      new Batch("AG", "235", 1, 24), new Batch("AH", "241", 10, 22), new Batch("AJ", "248", 22, 26),
      new Batch("AK", "252", 35, 20), new Batch("AL", "259", 48, 18));

  /** Same xorshift-style PRNG as seed.js's mulberry32, so the seeded catalog is byte-for-byte reproducible. */
  private static final class Mulberry32 {
    private int a;

    Mulberry32(int seed) {
      this.a = seed;
    }

    double next() {
      // Java's int arithmetic already wraps at 32 bits like JS's `|0`, and `*` already
      // matches Math.imul's semantics, so this is a direct line-for-line port.
      a = a + 0x6d2b79f5;
      int t = (a ^ (a >>> 15)) * (1 | a);
      t = (t + (t ^ (t >>> 7)) * (61 | t)) ^ t;
      int result = t ^ (t >>> 14);
      return (result & 0xFFFFFFFFL) / 4294967296.0;
    }
  }

  private Mulberry32 rand;

  private String pick(List<String> arr) {
    return arr.get((int) Math.floor(rand.next() * arr.size()));
  }

  private String pickWeighted(List<StatusWeight> entries) {
    int total = entries.stream().mapToInt(StatusWeight::weight).sum();
    double r = rand.next() * total;
    for (StatusWeight entry : entries) {
      r -= entry.weight();
      if (r <= 0) return entry.status();
    }
    return entries.get(entries.size() - 1).status();
  }

  private int intBetween(int min, int max) {
    return (int) Math.floor(rand.next() * (max - min + 1)) + min;
  }

  private long longBetween(long min, long max) {
    return (long) Math.floor(rand.next() * (max - min + 1)) + min;
  }

  private String daysAgo(int n) {
    return SEED_EPOCH.minusDays(n).format(ISO_DATE);
  }

  private String addDays(String dateStr, int n) {
    return LocalDate.parse(dateStr).plusDays(n).format(ISO_DATE);
  }

  private String actionForStatus(String status, String techName) {
    return switch (status) {
      case "intake" -> "Awaiting Triage";
      case "testing" -> "Diagnostic Testing";
      case "awaiting_repair" -> "Queued for Repair";
      case "in_repair" -> techName != null ? "Send to " + techName : "Internal Repair";
      case "ready_for_data_wipe" -> "Fixed Ready for Data Wipe";
      case "ready_for_qc" -> "Ready for QC";
      case "qc_failed" -> "Failed QC - Return to Repair";
      case "ready_to_list" -> "Ready to List";
      case "ready_to_restock" -> "Ready to Restock";
      case "listed" -> "Listed (With date listed)";
      case "sold" -> "Sold";
      case "returned" -> "Customer Return Open";
      case "parts_only" -> "Selling Parts Only";
      default -> status;
    };
  }

  private static final List<String> REPAIR_STAGES = List.of(
      "awaiting_repair", "in_repair", "ready_for_data_wipe", "ready_for_qc", "qc_failed",
      "ready_to_list", "ready_to_restock", "listed", "sold", "returned", "parts_only");

  private List<RepairTimelineEvent> buildRepairTimeline(String status, String purchaseDate, Technician tech) {
    List<RepairTimelineEvent> events = new ArrayList<>();
    events.add(event("ev-intake", purchaseDate, "Received into stock", null, "Logged into batch intake", null));

    String testDate = addDays(purchaseDate, 1);
    if (!"intake".equals(status)) {
      events.add(event("ev-test", testDate, "Diagnostic test completed", null, null, null));
    }
    if (tech != null && REPAIR_STAGES.contains(status)) {
      String repairDate = addDays(testDate, 1);
      int partsCost = intBetween(5, 45);
      int labourCost = intBetween(10, 30);
      events.add(event("ev-repair", repairDate, "Sent to " + tech.name(), tech.name(), null,
          BigDecimal.valueOf(partsCost + labourCost)));
    }
    return events;
  }

  private RepairTimelineEvent event(String id, String date, String label, String technician, String note, BigDecimal cost) {
    RepairTimelineEvent e = new RepairTimelineEvent();
    e.setId(id);
    e.setDate(date);
    e.setLabel(label);
    e.setTechnician(technician);
    e.setNote(note);
    e.setCost(cost);
    return e;
  }

  private static final List<String> QC_RESOLVED_STATUSES =
      List.of("ready_for_qc", "qc_failed", "ready_to_list", "ready_to_restock", "listed", "sold");

  private List<QcChecklistItem> buildQcChecklist(String status) {
    boolean resolved = QC_RESOLVED_STATUSES.contains(status);
    List<QcChecklistItem> items = new ArrayList<>();
    for (int i = 0; i < QC_CHECKLIST_LABELS.size(); i++) {
      QcChecklistItem item = new QcChecklistItem();
      item.setId("qc-" + i);
      item.setLabel(QC_CHECKLIST_LABELS.get(i));
      Boolean passed = !resolved ? null : ("qc_failed".equals(status) ? i != 7 : true);
      item.setPassed(passed);
      items.add(item);
    }
    return items;
  }

  private Device generateDevice(int index, String batchCode, String batchNo, int batchOffsetDays) {
    String manufacturer = pick(MANUFACTURERS);
    Catalog catalog = CATALOG.get(manufacturer);
    String model = pick(catalog.models());
    String capacity = pick(catalog.capacities());
    String colour = pick(COLOURS);
    String dataWipeStatus = pickWeighted(List.of(new StatusWeight("DWP", 6), new StatusWeight("DWF", 4)));
    String status = pickWeighted(STATUS_PLAN);
    boolean needsTech = List.of("in_repair", "ready_for_data_wipe", "ready_for_qc", "qc_failed").contains(status);
    Technician tech = (needsTech || rand.next() > 0.5) ? pickTechnician() : null;

    String purchaseDate = daysAgo(batchOffsetDays + intBetween(0, 3));
    int purchasePrice = intBetween(35, 220);
    int additionalCost = rand.next() > 0.7 ? intBetween(5, 30) : 0;

    String icloudStatus = "DWP".equals(dataWipeStatus) ? "UNLOCKED" : (rand.next() > 0.4 ? "LOCKED" : "UNLOCKED");
    String warranty = rand.next() > 0.45 ? "In Warranty" : "Out of Warranty";

    Grade grade = new Grade(pick(GRADES), pick(GRADES));

    boolean isSold = "sold".equals(status);
    boolean isListed = "listed".equals(status) || isSold;
    String dateListed = isListed ? addDays(purchaseDate, intBetween(4, 10)) : null;
    String dateSold = isSold ? addDays(dateListed != null ? dateListed : purchaseDate, intBetween(1, 14)) : null;
    Integer salePrice = isSold ? purchasePrice + additionalCost + intBetween(15, 90) : null;
    String soldTo = isSold ? pick(SOLD_TO_CHANNELS) : null;

    String skuNumber = String.format("%03d", index + 1);
    String id = batchCode + "-" + skuNumber;

    Device device = new Device();
    device.setId(id);
    device.setSku(id);
    device.setImei("35" + longBetween(1000000000L, 9999999999L));
    device.setBatchNo(batchNo);
    device.setDataWipeStatus(dataWipeStatus);
    device.setManufacturer(manufacturer);
    device.setModel(model);
    device.setCapacity(capacity);
    device.setColour(colour);
    device.setBatteryHealth(intBetween(76, 100));
    device.setQuantity(1);
    device.setPurchasePrice(BigDecimal.valueOf(purchasePrice));
    device.setAdditionalCost(BigDecimal.valueOf(additionalCost));
    device.setSupplier(pick(SUPPLIERS));
    device.setPurchaseDate(purchaseDate);
    device.setFaultMentioned(pick(FAULTS));
    device.setFaultIdentified(pick(FAULTS));
    device.setFurtherNotes(pick(FURTHER_NOTES));
    device.setAction(actionForStatus(status, tech != null ? tech.name() : null));
    device.setGrade(grade);
    device.setStatus(status);
    device.setIcloudStatus(icloudStatus);
    device.setWarranty(warranty);
    device.setAssignedTechnician(tech != null ? tech.name() : null);
    device.setRepairPartsCost(BigDecimal.valueOf(tech != null ? intBetween(5, 40) : 0));
    device.setRepairLabourCost(BigDecimal.valueOf(tech != null ? intBetween(10, 30) : 0));
    device.setPartsUsed(tech != null
        ? new ArrayList<>(List.of(pick(List.of("LCD Assembly", "Battery", "Back Glass", "Charging Flex", "Camera Module"))))
        : new ArrayList<>());
    device.setRepairTimeline(buildRepairTimeline(status, purchaseDate, tech));
    device.setQcChecklist(buildQcChecklist(status));
    device.setQcResult("qc_failed".equals(status) ? "Fail"
        : List.of("ready_to_list", "listed", "sold", "ready_to_restock").contains(status) ? "Pass" : "Pending");
    device.setEbayListingId(isListed ? "EBY-" + intBetween(100000, 999999) : null);
    device.setDateListed(dateListed);
    device.setDateSold(dateSold);
    device.setSalePrice(salePrice != null ? BigDecimal.valueOf(salePrice) : null);
    device.setSoldTo(soldTo);
    device.setTrackingNumber(isSold ? "TRK" + intBetween(100000000, 999999999) + "GB" : null);
    device.setReturnDetails("returned".equals(status)
        ? "Customer reported no power up on arrival - inspection pending" : null);
    return device;
  }

  private Technician pickTechnician() {
    return TECHNICIANS.get((int) Math.floor(rand.next() * TECHNICIANS.size()));
  }

  @Override
  public void run(ApplicationArguments args) {
    if (!enabled) return;
    if (deviceRepository.count() > 0) {
      log.info("Skipping demo data seed — devices already present.");
      return;
    }

    rand = new Mulberry32(20260805);
    List<Device> devices = new ArrayList<>();
    for (Batch batch : BATCHES) {
      for (int i = 0; i < batch.count(); i++) {
        devices.add(generateDevice(i, batch.code(), batch.batchNo(), batch.offset()));
      }
    }
    deviceRepository.saveAll(devices);
    log.info("Seeded {} devices.", devices.size());
  }
}
