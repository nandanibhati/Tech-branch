package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.PurchaseOrder;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.PurchaseOrderRepository;
import java.io.IOException;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class PurchaseOrderService {

  private final PurchaseOrderRepository repository;
  private final ObjectMapper objectMapper;

  public PurchaseOrderService(PurchaseOrderRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<PurchaseOrder> list() {
    return repository.findAllByOrderByCreatedAtDesc();
  }

  public PurchaseOrder get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Purchase order not found"));
  }

  public PurchaseOrder create(PurchaseOrder purchaseOrder) {
    return repository.save(purchaseOrder);
  }

  public PurchaseOrder update(String id, JsonNode patch) {
    PurchaseOrder existing = get(id);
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
}
