package com.techbranch.dto;

import com.techbranch.entity.Device;
import java.math.BigDecimal;

// Deliberately a narrow projection, not the full Device entity — everything else (internal
// purchase/cost price, fault notes, supplier, customer details, status, ...) must never
// leave the server in a wholesale response, not just be hidden by the frontend.
// wholesalePrice is the one price field here on purpose — a separate, staff-set selling
// price for this channel, not the internal cost. IMEI is included per the client — this is
// the one field here that identifies a specific physical unit, unlike everything else.
// furtherNotes is included too, per the client — a free-text note staff can use to tell a
// wholesaler anything not covered by the other fields (this is the SAME furtherNotes field
// shown/edited on the main Stock List, not a separate wholesale-only note). See
// WholesaleController.
public record WholesaleDeviceView(
    String sku,
    String imei,
    String manufacturer,
    String model,
    String capacity,
    String colour,
    Integer batteryHealth,
    Integer quantity,
    String screenGrade,
    String bodyGrade,
    BigDecimal wholesalePrice,
    String furtherNotes) {

  public static WholesaleDeviceView from(Device device) {
    return new WholesaleDeviceView(
        device.getSku(),
        device.getImei(),
        device.getManufacturer(),
        device.getModel(),
        device.getCapacity(),
        device.getColour(),
        device.getBatteryHealth(),
        device.getQuantity(),
        device.getGrade() != null ? device.getGrade().getScreen() : null,
        device.getGrade() != null ? device.getGrade().getBody() : null,
        device.getWholesalePrice(),
        device.getFurtherNotes());
  }
}
