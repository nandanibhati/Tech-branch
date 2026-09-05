package com.techbranch.repository;

import com.techbranch.entity.Device;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeviceRepository extends JpaRepository<Device, String> {
  List<Device> findAllByOrderByCreatedAtAsc();

  List<Device> findAllByWholesaleVisibleTrue();
}
