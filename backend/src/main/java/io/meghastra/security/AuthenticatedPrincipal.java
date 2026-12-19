package io.meghastra.security;

import io.meghastra.domain.PlatformRole;

public record AuthenticatedPrincipal(
    String userId,
    String email,
    String fullName,
    PlatformRole role,
    String organizationId,
    String defaultWorkspaceId,
    long expiresAtEpochSec) {}
