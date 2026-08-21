package com.techbranch.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "tasks")
@Getter
@Setter
@NoArgsConstructor
public class Task {

  @Id
  private String id;

  @Column(nullable = false)
  private String title;

  private String description;

  @Column(name = "assigned_to_id", nullable = false)
  private String assignedToId;

  @Column(name = "assigned_to_name", nullable = false)
  private String assignedToName;

  @Column(name = "assigned_by_name", nullable = false)
  private String assignedByName;

  @Column(name = "due_date")
  private String dueDate;

  @Column(nullable = false)
  private String status = "Pending";

  @Column(nullable = false)
  private String priority = "Medium";

  @Column(nullable = false)
  private String category = "General";

  @Column(name = "response_note")
  private String responseNote;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;
}
