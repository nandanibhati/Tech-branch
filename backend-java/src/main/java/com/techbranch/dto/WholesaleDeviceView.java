package com.techbranch.dto;

import com.techbranch.entity.Device;

// Deliberately a narrow projection, not the full Device entity — everything else (fault
// notes, cost/purchase price, supplier, customer details, ...) must never leave the server
// in a wholesale response, not just be hidden by the frontend. See WholesaleController.
public record WholesaleDeviceView(
    String sku, String status, String screenGrade, String bodyGrade, String colour, String manufacturer) {

  public static WholesaleDeviceView from(Device device) {
    return new WholesaleDeviceView(
        device.getSku(),
        device.getStatus(),
        device.getGrade() != null ? device.getGrade().getScreen() : null,
        device.getGrade() != null ? device.getGrade().getBody() : null,
        device.getColour(),
        device.getManufacturer());
  }
}
