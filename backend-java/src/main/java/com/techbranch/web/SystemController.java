package com.techbranch.web;

import com.techbranch.service.MasterService;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// The frontend's middleware (self-hosted, so a real server-to-server call rather than a
// browser-visible one) checks this on every request to decide whether to show the
// maintenance page — it has to be genuinely public (no token, no master key) since a
// signed-out visitor needs to see maintenance mode too. Read-only: whether maintenance is on
// isn't sensitive, only *changing* it is (that's MasterController, master-key gated).
@RestController
@RequestMapping("/api/system")
public class SystemController {

  private final MasterService masterService;

  public SystemController(MasterService masterService) {
    this.masterService = masterService;
  }

  @GetMapping("/maintenance")
  public Map<String, Boolean> maintenanceStatus() {
    return Map.of("enabled", masterService.getMaintenanceMode());
  }
}
