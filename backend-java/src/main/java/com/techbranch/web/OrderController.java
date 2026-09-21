package com.techbranch.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.techbranch.entity.Order;
import com.techbranch.service.OrderService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

  private final OrderService service;

  public OrderController(OrderService service) {
    this.service = service;
  }

  @GetMapping
  public List<Order> list() {
    return service.list();
  }

  // Reading the full ledger (list() above) is admin-only — it carries revenue/profit figures.
  // But the sale-logging flow (device-store.tsx's maybeLogSaleOrder) needs to know if a live
  // order already exists for a SKU before creating one, regardless of who's marking the device
  // Sold. This exposes only that boolean, so a non-admin session can dedupe its own sale
  // without ever touching the ledger itself. See SecurityConfig for the matching ADMIN+EMPLOYEE
  // rule carved out ahead of the general /api/orders/** admin-only one.
  @GetMapping("/exists")
  public Map<String, Boolean> exists(@RequestParam String value) {
    return Map.of("exists", service.hasLiveOrder(value));
  }

  @PostMapping("/bulk")
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> bulkImport(@RequestBody JsonNode rows) {
    int count = service.bulkImport(rows);
    return Map.of("success", true, "count", count);
  }

  @GetMapping("/{id}")
  public Order get(@PathVariable String id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public Order create(@RequestBody Order order) {
    return service.create(order);
  }

  @PutMapping("/{id}")
  public Order update(@PathVariable String id, @RequestBody JsonNode patch) {
    return service.update(id, patch);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable String id) {
    service.delete(id);
  }
}
