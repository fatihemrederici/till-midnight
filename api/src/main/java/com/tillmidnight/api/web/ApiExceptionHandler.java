package com.tillmidnight.api.web;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// Turns API errors into clear JSON answers.
@RestControllerAdvice
public class ApiExceptionHandler {

    // The engine throws IllegalArgumentException for an invalid list of choices.
    @ExceptionHandler(IllegalArgumentException.class)
    // The error is in the request, so we return 400.
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleBadRequest(IllegalArgumentException exception) {
        // Cevap: {"error": "Run is not finished"}
        return Map.of("error", exception.getMessage());
    }
}
