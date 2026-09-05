package com.techbranch.web;

import com.techbranch.dto.WholesaleDeviceView;
import com.techbranch.repository.DeviceRepository;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// ROLE_WHOLESALER only (see SecurityConfig) — this is the entire surface a wholesaler
// account can reach. Every other resource endpoint explicitly excludes that role. Returns
// WholesaleDeviceView projections, never the full Device entity, so fault notes, cost/
// purchase price, supplier, and customer details can't leak here regardless of what the
// frontend does with the response.
@RestController
@RequestMapping("/api/wholesale")
public class WholesaleController {

  private final DeviceRepository deviceRepository;

  public WholesaleController(DeviceRepository deviceRepository) {
    this.deviceRepository = deviceRepository;
  }

  @GetMapping("/devices")
  public List<WholesaleDeviceView> devices() {
    return deviceRepository.findAllByWholesaleVisibleTrue().stream().map(WholesaleDeviceView::from).toList();
  }
}
