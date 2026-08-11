package com.techbranch.repository;

import com.techbranch.entity.PurchaseOrder;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, String> {
  List<PurchaseOrder> findAllByOrderByCreatedAtDesc();
}
