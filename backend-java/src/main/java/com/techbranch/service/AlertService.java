package com.techbranch.service;

import com.techbranch.entity.Alert;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.AlertRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class AlertService {

  private final AlertRepository repository;

  public AlertService(AlertRepository repository) {
    this.repository = repository;
  }

  public List<Alert> list() {
    return repository.findAllByOrderByCreatedAtDesc();
  }

  public Alert get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Alert not found"));
  }

  public Alert create(Alert alert) {
    if (alert.getId() == null || alert.getId().isBlank()) {
      alert.setId(UUID.randomUUID().toString());
    }
    return repository.save(alert);
  }

  public void delete(String id) {
    repository.delete(get(id));
  }
}
