package com.techbranch.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.techbranch.entity.Setting;
import com.techbranch.service.SettingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings")
public class SettingController {

  private final SettingService service;

  public SettingController(SettingService service) {
    this.service = service;
  }

  @GetMapping
  public Setting get() {
    return service.getOrCreate();
  }

  @PutMapping
  public Setting update(@RequestBody JsonNode patch) {
    return service.update(patch);
  }
}
