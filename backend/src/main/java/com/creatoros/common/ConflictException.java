package com.creatoros.common;

import java.time.Instant;

/**
 * Thrown when an update conflicts with a newer version already persisted in the database.
 */
public class ConflictException extends RuntimeException {

    private final Long currentVersion;
    private final Instant currentUpdatedAt;

    public ConflictException(String message, Long currentVersion, Instant currentUpdatedAt) {
        super(message);
        this.currentVersion = currentVersion;
        this.currentUpdatedAt = currentUpdatedAt;
    }

    public Long getCurrentVersion() {
        return currentVersion;
    }

    public Instant getCurrentUpdatedAt() {
        return currentUpdatedAt;
    }
}
