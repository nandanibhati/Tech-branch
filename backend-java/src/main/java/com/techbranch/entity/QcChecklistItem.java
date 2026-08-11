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
public class QcChecklistItem {

  @Column(nullable = false)
  private String id;

  @Column(nullable = false)
  private String label;

  private Boolean passed;
}
