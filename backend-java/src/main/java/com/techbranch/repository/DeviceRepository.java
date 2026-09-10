package com.techbranch.repository;

import com.techbranch.entity.Device;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeviceRepository extends JpaRepository<Device, String> {
  List<Device> findAllByOrderByCreatedAtAsc();

  // Status must be re-checked here, not just the wholesaleVisible flag — a device gets
  // flipped visible the moment it becomes Ready to List/Listed, but nothing automatically
  // clears that flag if it later moves on (sold, back into repair, failed QC, ...). Without
  // this filter the wholesaler-facing read kept surfacing stale devices that had long since
  // left the eligible funnel.
  List<Device> findAllByWholesaleVisibleTrueAndStatusIn(List<String> statuses);
}
