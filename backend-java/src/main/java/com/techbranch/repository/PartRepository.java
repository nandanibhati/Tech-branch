package com.techbranch.repository;

import com.techbranch.entity.Part;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PartRepository extends JpaRepository<Part, String> {
  List<Part> findAllByOrderByNameAsc();

  // Single conditional UPDATE so the stock-check and decrement happen atomically —
  // mirrors the Mongo findOneAndUpdate({id, quantityInStock: {$gte: quantity}}, {$inc}) guard,
  // preventing two concurrent requests from both reading the same stock count and going negative.
  @Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query("update Part p set p.quantityInStock = p.quantityInStock - :quantity where p.id = :id and p.quantityInStock >= :quantity")
  int decrementStockIfAvailable(@Param("id") String id, @Param("quantity") int quantity);
}
