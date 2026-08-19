package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Task;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.TaskRepository;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class TaskService {

  private final TaskRepository repository;
  private final ObjectMapper objectMapper;

  public TaskService(TaskRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Task> list() {
    return repository.findAllByOrderByCreatedAtDesc();
  }

  public Task get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Task not found"));
  }

  public Task create(Task task) {
    if (task.getId() == null || task.getId().isBlank()) {
      task.setId(UUID.randomUUID().toString());
    }
    return repository.save(task);
  }

  public Task update(String id, JsonNode patch) {
    Task existing = get(id);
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
