package com.techbranch.repository;

import com.techbranch.entity.Template;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TemplateRepository extends JpaRepository<Template, String> {
  List<Template> findAllByOrderByCreatedAtDesc();
}
