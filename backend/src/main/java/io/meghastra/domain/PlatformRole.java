package io.meghastra.domain;

public enum PlatformRole {
  SUPER_ADMIN,
  ORG_OWNER,
  ORG_ADMIN,
  CLOUD_ARCHITECT,
  DEVELOPER,
  FINANCE_MANAGER,
  VIEWER;

  public boolean canManageOrganization() {
    return this == SUPER_ADMIN || this == ORG_OWNER || this == ORG_ADMIN;
  }

  public boolean canExecuteOperations() {
    return this == SUPER_ADMIN
        || this == ORG_OWNER
        || this == ORG_ADMIN
        || this == CLOUD_ARCHITECT
        || this == DEVELOPER;
  }

  public boolean canManageFinOps() {
    return this == SUPER_ADMIN
        || this == ORG_OWNER
        || this == ORG_ADMIN
        || this == FINANCE_MANAGER
        || this == CLOUD_ARCHITECT;
  }
}
