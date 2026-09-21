package com.techbranch.web;

import com.techbranch.dto.WholesaleDeviceView;
import com.techbranch.repository.DeviceRepository;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// ROLE_WHOLESALER or ROLE_ADMIN (see SecurityConfig) — this is the entire surface a
// wholesaler account can reach; every other resource endpoint explicitly excludes that role.
// Admins can hit it too, purely to preview the same restricted view. Returns
// WholesaleDeviceView projections, never the full Device entity, so fault notes, cost/
// purchase price, supplier, customer details, and status can't leak here regardless of what
// the frontend does with the response.
@RestController
@RequestMapping("/api/wholesale")
public class WholesaleController {

  private static final List<String> ELIGIBLE_STATUSES = List.of("ready_to_list", "listed");

  private final DeviceRepository deviceRepository;

  public WholesaleController(DeviceRepository deviceRepository) {
    this.deviceRepository = deviceRepository;
  }

  @GetMapping("/devices")
  public List<WholesaleDeviceView> devices() {
    return deviceRepository.findAllByWholesaleVisibleTrueAndStatusIn(ELIGIBLE_STATUSES).stream()
        .map(WholesaleDeviceView::from)
        .toList();
  }
}
