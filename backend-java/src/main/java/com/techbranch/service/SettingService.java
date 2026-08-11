package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Setting;
import com.techbranch.exception.BadRequestException;
import com.techbranch.repository.SettingRepository;
import java.io.IOException;
import org.springframework.stereotype.Service;

@Service
public class SettingService {

  private final SettingRepository repository;
  private final ObjectMapper objectMapper;

  public SettingService(SettingRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public Setting getOrCreate() {
    return repository.findById(Setting.SINGLETON_ID).orElseGet(() -> {
      Setting setting = new Setting();
      setting.setId(Setting.SINGLETON_ID);
      return repository.save(setting);
    });
  }

  public Setting update(JsonNode patch) {
    Setting existing = getOrCreate();
    try {
      objectMapper.readerForUpdating(existing).readValue(patch);
    } catch (IOException e) {
      throw new BadRequestException(e.getMessage());
    }
    existing.setId(Setting.SINGLETON_ID);
    return repository.save(existing);
  }
}
