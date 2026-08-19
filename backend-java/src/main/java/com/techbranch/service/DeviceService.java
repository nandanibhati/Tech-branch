package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Device;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.DeviceRepository;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class DeviceService {

  private final DeviceRepository repository;
  private final ObjectMapper objectMapper;

  public DeviceService(DeviceRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Device> list() {
    return repository.findAllByOrderByCreatedAtAsc();
  }

  public Device get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Device not found"));
  }

  public Device create(Device device) {
    return repository.save(device);
  }

  public Device update(String id, JsonNode patch) {
    Device existing = get(id);
    try {
      objectMapper.readerForUpdating(existing).readValue(patch);
    } catch (IOException e) {
      throw new BadRequestException(e.getMessage());
    }
    existing.setId(id);
    return repository.save(existing);
  }

  // Applies the same patch to every device in `ids` — mirrors devicesController.js's
  // bulkUpdateDevices, used by the stock list's "Edit selected" bulk action.
  public List<Device> bulkUpdate(List<String> ids, JsonNode patch) {
    List<Device> updated = new ArrayList<>();
    for (String id : ids) {
      Device existing = repository.findById(id).orElse(null);
      if (existing == null) continue;
      try {
        objectMapper.readerForUpdating(existing).readValue(patch);
      } catch (IOException e) {
        throw new BadRequestException(e.getMessage());
      }
      existing.setId(id);
      updated.add(repository.save(existing));
    }
    return updated;
  }

  public void delete(String id) {
    Device existing = get(id);
    repository.delete(existing);
  }
}
