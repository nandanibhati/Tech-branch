package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Template;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.TemplateRepository;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class TemplateService {

  private final TemplateRepository repository;
  private final ObjectMapper objectMapper;

  public TemplateService(TemplateRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Template> list() {
    return repository.findAllByOrderByCreatedAtDesc();
  }

  public Template get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Template not found"));
  }

  public Template create(Template template) {
    if (template.getId() == null || template.getId().isBlank()) {
      template.setId(UUID.randomUUID().toString());
    }
    return repository.save(template);
  }

  public Template update(String id, JsonNode patch) {
    Template existing = get(id);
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
