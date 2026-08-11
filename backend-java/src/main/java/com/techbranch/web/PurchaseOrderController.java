package com.techbranch.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.techbranch.entity.PurchaseOrder;
import com.techbranch.service.PurchaseOrderService;
import java.util.List;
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
@RequestMapping("/api/purchase-orders")
public class PurchaseOrderController {

  private final PurchaseOrderService service;

  public PurchaseOrderController(PurchaseOrderService service) {
    this.service = service;
  }

  @GetMapping
  public List<PurchaseOrder> list() {
    return service.list();
  }

  @GetMapping("/{id}")
  public PurchaseOrder get(@PathVariable String id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public PurchaseOrder create(@RequestBody PurchaseOrder purchaseOrder) {
    return service.create(purchaseOrder);
  }

  @PutMapping("/{id}")
  public PurchaseOrder update(@PathVariable String id, @RequestBody JsonNode patch) {
    return service.update(id, patch);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable String id) {
    service.delete(id);
  }
}
