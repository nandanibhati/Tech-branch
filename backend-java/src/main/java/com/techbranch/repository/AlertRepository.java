package com.techbranch.repository;

import com.techbranch.entity.Alert;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlertRepository extends JpaRepository<Alert, String> {
  List<Alert> findAllByOrderByCreatedAtDesc();
}
