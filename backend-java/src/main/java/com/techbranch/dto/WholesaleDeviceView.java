package com.techbranch.dto;

import com.techbranch.entity.Device;
import java.math.BigDecimal;

// Deliberately a narrow projection, not the full Device entity — everything else (IMEI,
// internal purchase/cost price, fault notes, supplier, customer details, status, ...) must
// never leave the server in a wholesale response, not just be hidden by the frontend.
// wholesalePrice is the one price field here on purpose — a separate, staff-set selling
// price for this channel, not the internal cost. See WholesaleController.
public record WholesaleDeviceView(
    String sku,
    String manufacturer,
    String model,
    String capacity,
    String colour,
    Integer batteryHealth,
    Integer quantity,
    String screenGrade,
    String bodyGrade,
    BigDecimal wholesalePrice) {

  public static WholesaleDeviceView from(Device device) {
    return new WholesaleDeviceView(
        device.getSku(),
        device.getManufacturer(),
        device.getModel(),
        device.getCapacity(),
        device.getColour(),
        device.getBatteryHealth(),
        device.getQuantity(),
        device.getGrade() != null ? device.getGrade().getScreen() : null,
        device.getGrade() != null ? device.getGrade().getBody() : null,
        device.getWholesalePrice());
  }
}
