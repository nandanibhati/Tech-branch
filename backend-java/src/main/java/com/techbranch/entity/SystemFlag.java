package com.techbranch.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "system_flags")
@Getter
@Setter
@NoArgsConstructor
public class SystemFlag {

  @Id
  private String id;

  @Column(name = "maintenance_mode", nullable = false)
  private boolean maintenanceMode = false;
}
