package com.techbranch.web;

import com.techbranch.exception.BadRequestException;
import com.techbranch.exception.ForbiddenException;
import com.techbranch.exception.NotFoundException;
import com.techbranch.exception.UnauthorizedException;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Mirrors server.js's Express error middleware: same {"error": "..."} body shape and
 * status-code mapping (duplicate key -> 400, validation/not-found -> 400/404, else 500),
 * so the frontend's request() helper (which reads body.error) needs no changes.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
  private static final Pattern DUPLICATE_KEY_DETAIL = Pattern.compile("Key \\(([^)]+)\\)=");

  @ExceptionHandler(NotFoundException.class)
  public ResponseEntity<Map<String, String>> handleNotFound(NotFoundException e) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
  }

  @ExceptionHandler(BadRequestException.class)
  public ResponseEntity<Map<String, String>> handleBadRequest(BadRequestException e) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage()));
  }

  @ExceptionHandler(UnauthorizedException.class)
  public ResponseEntity<Map<String, String>> handleUnauthorized(UnauthorizedException e) {
    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", e.getMessage()));
  }

  @ExceptionHandler(ForbiddenException.class)
  public ResponseEntity<Map<String, String>> handleForbidden(ForbiddenException e) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException e) {
    String message = e.getBindingResult().getFieldErrors().stream()
        .findFirst()
        .map(f -> f.getField() + " " + f.getDefaultMessage())
        .orElse("Validation failed.");
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", message));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<Map<String, String>> handleDuplicateKey(DataIntegrityViolationException e) {
    String detail = e.getMostSpecificCause().getMessage();
    Matcher matcher = DUPLICATE_KEY_DETAIL.matcher(detail == null ? "" : detail);
    String field = matcher.find() ? matcher.group(1) : "value";
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(Map.of("error", "A record with that " + field + " already exists."));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Map<String, String>> handleUnexpected(Exception e) {
    log.error("Unhandled exception", e);
    // Log the real exception server-side but never echo e.getMessage() to the client —
    // for things like SQLExceptions or NPEs that message can contain table/column names,
    // query fragments, or other internals we don't want to hand to an API caller.
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
        .body(Map.of("error", "Something went wrong. Please try again."));
  }
}
