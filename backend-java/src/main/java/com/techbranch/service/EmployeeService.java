package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Employee;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.EmployeeRepository;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class EmployeeService {

  private final EmployeeRepository repository;
  private final ObjectMapper objectMapper;

  public EmployeeService(EmployeeRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Employee> list() {
    return repository.findAllByOrderByNameAsc();
  }

  public Employee get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Employee not found"));
  }

  public Employee create(Employee employee) {
    if (employee.getId() == null || employee.getId().isBlank()) {
      employee.setId(UUID.randomUUID().toString());
    }
    return repository.save(employee);
  }

  public Employee update(String id, JsonNode patch) {
    Employee existing = get(id);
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
