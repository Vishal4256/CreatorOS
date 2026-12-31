package com.creatoros.agent;

/**
 * Thrown when an AI agent produces malformed, incomplete, or constraint-violating JSON output.
 */
public class AgentOutputValidationException extends RuntimeException {

    public AgentOutputValidationException(String message) {
        super(message);
    }

    public AgentOutputValidationException(String message, Throwable cause) {
        super(message, cause);
    }
}
