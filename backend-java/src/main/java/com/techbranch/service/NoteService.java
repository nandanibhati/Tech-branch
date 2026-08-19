package com.techbranch.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techbranch.entity.Note;
import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.repository.NoteRepository;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class NoteService {

  private final NoteRepository repository;
  private final ObjectMapper objectMapper;

  public NoteService(NoteRepository repository, ObjectMapper objectMapper) {
    this.repository = repository;
    this.objectMapper = objectMapper;
  }

  public List<Note> list() {
    return repository.findAllByOrderByCreatedAtDesc();
  }

  public Note get(String id) {
    return repository.findById(id).orElseThrow(() -> new NotFoundException("Note not found"));
  }

  public Note create(Note note) {
    if (note.getId() == null || note.getId().isBlank()) {
      note.setId(UUID.randomUUID().toString());
    }
    return repository.save(note);
  }

  public Note update(String id, JsonNode patch) {
    Note existing = get(id);
    try {
      objectMapper.readerForUpdating(existing).readValue(patch);
    } catch (IOException e) {
      throw new BadRequestException(e.getMessage());
    }
    existing.setId(id);
    return repository.save(existing);
  }

  public void delete(String id) {
    repository.delete(get(id));
  }
}
