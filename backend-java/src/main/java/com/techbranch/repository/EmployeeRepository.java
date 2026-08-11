package com.techbranch.repository;

import com.techbranch.entity.Employee;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeRepository extends JpaRepository<Employee, String> {
  List<Employee> findAllByOrderByNameAsc();
}
