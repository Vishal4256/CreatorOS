package com.creatoros.ai;

import org.springframework.http.HttpStatus;

/**
 * Typed domain exception for server-side AI provider configuration, rate-limit,
 * timeout, and upstream failures mapped cleanly into RFC 7807 ProblemDetail.
 */
public class AiServiceException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    public AiServiceException(HttpStatus status, String title, String message) {
        super(message);
        this.status = status;
        this.title = title;
    }

    public AiServiceException(HttpStatus status, String title, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}
