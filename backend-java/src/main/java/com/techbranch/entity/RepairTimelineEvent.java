package com.techbranch.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
public class RepairTimelineEvent {

  @Column(nullable = false)
  private String id;

  @Column(nullable = false)
  private String date;

  @Column(nullable = false)
  private String label;

  private String technician;
  private String note;
  private BigDecimal cost;

  @Column(name = "returned_date")
  private String returnedDate;
}
