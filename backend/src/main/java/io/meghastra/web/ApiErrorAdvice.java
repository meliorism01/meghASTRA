package io.meghastra.web;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiErrorAdvice {
  private static final Logger log = LoggerFactory.getLogger(ApiErrorAdvice.class);

  @ExceptionHandler(ResponseStatusException.class)
  public ResponseEntity<Map<String, Object>> handleStatus(ResponseStatusException ex) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("error", ex.getReason() != null ? ex.getReason() : "Request failed");
    body.put("status", ex.getStatusCode().value());
    if (MDC.get("correlationId") != null) {
      body.put("correlationId", MDC.get("correlationId"));
    }
    body.put("timestamp", Instant.now().toString());
    return ResponseEntity.status(ex.getStatusCode()).body(body);
  }

  @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
  public ResponseEntity<Map<String, Object>> handleBadPayload(Exception ex) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("error", "Malformed or invalid JSON request payload.");
    body.put("status", HttpStatus.BAD_REQUEST.value());
    if (MDC.get("correlationId") != null) {
      body.put("correlationId", MDC.get("correlationId"));
    }
    body.put("timestamp", Instant.now().toString());
    return ResponseEntity.badRequest().body(body);
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex) {
    String corrId = MDC.get("correlationId");
    log.error("Unhandled API exception [correlationId={}]: {}", corrId, ex.getMessage(), ex);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("error", "Internal server error. Please retry or check correlationId in server logs.");
    body.put("status", HttpStatus.INTERNAL_SERVER_ERROR.value());
    if (corrId != null) {
      body.put("correlationId", corrId);
    }
    body.put("timestamp", Instant.now().toString());
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
  }
}
