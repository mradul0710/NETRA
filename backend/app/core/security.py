from enum import Enum
from typing import Optional
from fastapi import Header, HTTPException, status


class UserRole(str, Enum):
    SUPER_ADMIN = "Super Administrator"
    ADMIN = "Administrator"
    SOC_ANALYST = "SOC Analyst"
    VIEWER = "Read-only Viewer"


def require_role(*allowed_roles: UserRole):
    """Dependency skeleton for RBAC enforcement in production deployments."""

    def dependency(x_netra_role: Optional[str] = Header(default=None)) -> UserRole:
        if x_netra_role is None:
            return UserRole.SOC_ANALYST
        try:
            role = UserRole(x_netra_role)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid NETRA role header",
            ) from exc
        if allowed_roles and role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{role.value}' is not authorized for this operation",
            )
        return role

    return dependency
