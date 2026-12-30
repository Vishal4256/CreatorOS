package com.creatoros.common;

/**
 * Thrown when a requested domain resource cannot be located in persistence.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
