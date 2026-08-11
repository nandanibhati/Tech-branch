package com.techbranch.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
public class PartUsage {

  @Column(nullable = false)
  private String id;

  @Column(nullable = false)
  private String date;

  @Column(nullable = false)
  private Integer quantity;

  @Column(name = "device_ref")
  private String deviceRef;

  private String note;

  public PartUsage(String id, String date, Integer quantity, String deviceRef, String note) {
    this.id = id;
    this.date = date;
    this.quantity = quantity;
    this.deviceRef = deviceRef;
    this.note = note;
  }
}
