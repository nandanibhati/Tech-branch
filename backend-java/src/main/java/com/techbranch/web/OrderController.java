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
