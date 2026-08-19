package com.techbranch.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Device;
import com.techbranch.exception.BadRequestException;
import com.techbranch.service.DeviceService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/devices")
public class DeviceController {

  private final DeviceService service;
  private final ObjectMapper objectMapper;

  public DeviceController(DeviceService service, ObjectMapper objectMapper) {
    this.service = service;
    this.objectMapper = objectMapper;
  }

  @GetMapping
  public List<Device> list() {
    return service.list();
  }

  @GetMapping("/{id}")
  public Device get(@PathVariable String id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public Device create(@RequestBody Device device) {
    return service.create(device);
  }

  @PutMapping("/{id}")
  public Device update(@PathVariable String id, @RequestBody JsonNode patch) {
    return service.update(id, patch);
  }

  // Response shape (matched/modified/devices) mirrors devicesController.js's bulkUpdateDevices
  // so the frontend's devicesApi.bulkUpdate works unchanged against either backend.
  @PatchMapping("/bulk")
  public Map<String, Object> bulkUpdate(@RequestBody JsonNode body) {
    List<String> ids = new ArrayList<>();
    if (body.has("ids") && body.get("ids").isArray()) {
      body.get("ids").forEach((node) -> ids.add(node.asText()));
    }
    if (ids.isEmpty()) {
      throw new BadRequestException("No devices selected.");
    }
    JsonNode patch = body.has("patch") ? body.get("patch") : objectMapper.createObjectNode();
    List<Device> devices = service.bulkUpdate(ids, patch);
    return Map.of("matched", devices.size(), "modified", devices.size(), "devices", devices);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable String id) {
    service.delete(id);
  }
}
