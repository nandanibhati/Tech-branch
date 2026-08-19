package com.techbranch.repository;

import com.techbranch.entity.Task;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, String> {
  List<Task> findAllByOrderByCreatedAtDesc();
}
