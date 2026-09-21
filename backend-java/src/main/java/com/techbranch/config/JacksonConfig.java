package com.techbranch.config;

import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class JacksonConfig {

  // Every *Service#update() does objectMapper.readerForUpdating(existing).readValue(patch) to
  // apply a partial PATCH. Jackson's default for List/Set/Map-valued properties in that mode is
  // to *merge* into the existing collection (update elements by index, keep whatever the patch
  // didn't cover) rather than replace it outright — fine for scalar fields, wrong for
  // @ElementCollection lists like Device.repairTimeline/qcChecklist or Setting's list fields,
  // where a shorter patch list is meant to remove trailing entries and a reordered one is meant
  // to replace the order, not merge positionally. setDefaultMergeable(false) makes those
  // properties get replaced wholesale instead, matching what every caller of update() actually
  // expects a JSON PATCH to do. This only affects the merge-into-existing-instance path used by
  // readerForUpdating; ordinary deserialization (building a fresh object) is unaffected.
  @Bean
  public Jackson2ObjectMapperBuilderCustomizer disableDefaultMerging() {
    return builder -> builder.postConfigurer(mapper -> mapper.setDefaultMergeable(false));
  }
}
