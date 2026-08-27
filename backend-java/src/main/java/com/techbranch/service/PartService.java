package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Part;
import com.techbranch.entity.PartUsage;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.PartRepository;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PartService {

  private final PartRepository repository;
  private final ObjectMapper objectMapper;

  public PartService(PartRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Part> list() {
    return repository.findAllByOrderByNameAsc();
  }

  public Part get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
  }

  public Part create(Part part) {
    // id has no @GeneratedValue (it's a plain text PK) — every sibling create() falls
    // back to a UUID when the caller omits one; this one didn't, so a direct API call
    // without an id hit a NOT NULL violation instead of a clean save.
    if (part.getId() == null || part.getId().isBlank()) {
      part.setId(UUID.randomUUID().toString());
    }
    return repository.save(part);
  }

  public Part update(String id, JsonNode patch) {
    Part existing = get(id);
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

  @Transactional
  public Part use(String id, JsonNode body) {
    JsonNode quantityNode = body.get("quantity");
    double quantity = quantityNode != null && quantityNode.isNumber() ? quantityNode.asDouble() : Double.NaN;
    if (Double.isNaN(quantity) || quantity <= 0) {
      throw new BadRequestException("Quantity must be a positive number.");
    }
    int qty = (int) quantity;

    // Single conditional UPDATE (PartRepository#decrementStockIfAvailable) so the stock
    // check and decrement happen atomically — two concurrent requests can't both read the
    // same stock count and both succeed.
    int updated = repository.decrementStockIfAvailable(id, qty);
    if (updated == 0) {
      Part existing = get(id);
      throw new BadRequestException("Only " + existing.getQuantityInStock() + " in stock.");
    }

    Part part = get(id);
    PartUsage usage = new PartUsage(
        UUID.randomUUID().toString(),
        LocalDate.now().toString(),
        qty,
        textOrNull(body, "deviceRef"),
        textOrNull(body, "note"));
    part.getUsageLog().add(0, usage);
    return repository.save(part);
  }

  private static String textOrNull(JsonNode body, String field) {
    JsonNode node = body.get(field);
    if (node == null || node.isNull()) return null;
    String value = node.asText();
    return value.isBlank() ? null : value;
  }
}
