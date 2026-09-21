package com.techbranch.repository;

import com.techbranch.entity.Order;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, String> {
  List<Order> findAllByOrderByCreatedAtDesc();

  // Case-insensitive on both fields since orderId/sku can be free-typed (manual entry,
  // Excel/eBay import) rather than always copied verbatim — see OrderService#hasLiveOrder.
  List<Order> findBySkuIgnoreCaseOrOrderIdIgnoreCase(String sku, String orderId);
}
