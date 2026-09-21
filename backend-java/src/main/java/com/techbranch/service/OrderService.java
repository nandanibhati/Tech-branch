package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Order;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.OrderRepository;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class OrderService {

  private static final Set<String> VALID_STATUSES = Set.of(
      "Pending", "Hold", "Expecting", "Shipped", "Delivered", "Returned", "Cancelled", "Partial Refund");

  private final OrderRepository repository;
  private final ObjectMapper objectMapper;

  public OrderService(OrderRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Order> list() {
    return repository.findAllByOrderByCreatedAtDesc();
  }

  public Order get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Order not found"));
  }

  private static final Set<String> DEAD_STATUSES = Set.of("Cancelled", "Returned");

  // Mirrors the frontend's own "already logged" check (device-store.tsx's maybeLogSaleOrder)
  // but only returns a boolean — lets a non-admin session dedupe its own sale without needing
  // read access to the ledger itself (see OrderController#exists / SecurityConfig).
  public boolean hasLiveOrder(String value) {
    if (value == null || value.isBlank()) return false;
    return repository.findBySkuIgnoreCaseOrOrderIdIgnoreCase(value, value).stream()
        .anyMatch(order -> !DEAD_STATUSES.contains(order.getStatus()));
  }

  public Order create(Order order) {
    if (order.getId() == null || order.getId().isBlank()) {
      order.setId(UUID.randomUUID().toString());
    }
    return repository.save(order);
  }

  public Order update(String id, JsonNode patch) {
    Order existing = get(id);
    try {
      objectMapper.readerForUpdating(existing).readValue(patch);
    } catch (IOException e) {
      throw new BadRequestException(e.getMessage());
    }
    existing.setId(id);
    return repository.save(existing);
  }

  public void delete(String id) {
    repository.delete(get(id));
  }

  public int bulkImport(JsonNode rows) {
    if (rows == null || !rows.isArray()) return 0;

    List<Order> normalized = new ArrayList<>();
    for (JsonNode row : rows) {
      Order order = normalizeImportRow(row);
      if (order.getOrderId() != null && !order.getOrderId().isBlank()) {
        normalized.add(order);
      }
    }
    if (!normalized.isEmpty()) {
      repository.saveAll(normalized);
    }
    return normalized.size();
  }

  private Order normalizeImportRow(JsonNode row) {
    BigDecimal quantity = toNumber(pick(row, "quantity", "Quantity", "qty", "Qty"));
    if (quantity.signum() == 0) quantity = BigDecimal.ONE;
    BigDecimal costPrice = toNumber(pick(row, "costPrice", "Cost Price", "cost", "Cost"));
    BigDecimal sellingPrice = toNumber(pick(row, "sellingPrice", "Selling Price", "price", "Price"));
    BigDecimal ebayFee = toNumber(pick(row, "ebayFee", "eBay Fee", "Platform Fee", "platformFee"));
    BigDecimal adFee = toNumber(pick(row, "adFee", "Ad Fee"));
    BigDecimal deliveryCost = toNumber(pick(row, "deliveryCost", "Delivery Cost", "delivery", "Delivery"));

    BigDecimal revenue = quantity.multiply(sellingPrice);
    BigDecimal totalCost = quantity.multiply(costPrice).add(ebayFee).add(adFee).add(deliveryCost);
    BigDecimal profit = revenue.subtract(totalCost);
    BigDecimal margin = revenue.signum() > 0
        ? profit.divide(revenue, 10, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).setScale(2, RoundingMode.HALF_UP)
        : BigDecimal.ZERO;

    String orderId = textOrEmpty(pick(row, "orderId", "Order ID", "order id"));
    String rawStatus = textOrEmpty(pick(row, "status", "Status"));
    String status = VALID_STATUSES.contains(rawStatus) ? rawStatus : "Pending";
    String rawCourier = textOrEmpty(pick(row, "courierScanned", "Courier Scanned"));
    String courierScanned = "Yes".equals(rawCourier) || "No".equals(rawCourier) ? rawCourier : "No";

    Order order = new Order();
    order.setId(UUID.randomUUID().toString());
    String site = textOrEmpty(pick(row, "site", "Site"));
    order.setSite(site.isEmpty() ? "Unknown" : site);
    order.setOrderId(orderId);
    order.setSku(textOrNull(pick(row, "sku", "SKU")));
    order.setProduct(textOrNull(pick(row, "product", "Product")));
    order.setDate(textOrNull(pick(row, "date", "Date")));
    order.setQuantity(quantity.intValue());
    order.setCostPrice(costPrice);
    order.setSellingPrice(sellingPrice);
    order.setEbayFee(ebayFee);
    order.setAdFee(adFee);
    order.setDeliveryCost(deliveryCost);
    order.setRevenue(revenue);
    order.setProfit(profit);
    order.setMargin(margin);
    order.setStatus(status);
    order.setCourierScanned(courierScanned);
    order.setTrackingNo(textOrNull(pick(row, "trackingNo", "Tracking No", "Tracking Number")));
    order.setNotes(textOrNull(pick(row, "notes", "Notes")));
    order.setEmployeeName(textOrNull(pick(row, "employeeName", "Employee", "Employee Name")));
    return order;
  }

  private static JsonNode pick(JsonNode row, String... keys) {
    for (String key : keys) {
      JsonNode value = row.get(key);
      if (value != null && !value.isNull() && !(value.isTextual() && value.asText().trim().isEmpty())) {
        return value;
      }
    }
    return null;
  }

  private static BigDecimal toNumber(JsonNode value) {
    if (value == null) return BigDecimal.ZERO;
    if (value.isNumber()) return value.decimalValue();
    try {
      return new BigDecimal(value.asText().trim());
    } catch (NumberFormatException e) {
      return BigDecimal.ZERO;
    }
  }

  private static String textOrEmpty(JsonNode value) {
    return value == null ? "" : value.asText("").trim();
  }

  private static String textOrNull(JsonNode value) {
    String text = textOrEmpty(value);
    return text.isEmpty() ? null : text;
  }
}
