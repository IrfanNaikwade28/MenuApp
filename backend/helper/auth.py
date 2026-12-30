import base64
import hashlib
import hmac
import os

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from database.db import get_db
from database.models import OwnerUser

# Temporary basic auth (will be replaced by WorkOS later)
DEMO_OWNER_PASSWORD = os.getenv("DEMO_OWNER_PASSWORD", "owner123")
SECRET_KEY = os.getenv("AUTH_SECRET_KEY", "mymenu-dev-secret-change-with-workos")


def _sign(value: str) -> str:
    return hmac.new(SECRET_KEY.encode(), value.encode(), hashlib.sha256).hexdigest()


def create_token(o_uid: str) -> str:
    """Create a simple signed token containing the owner's UID."""
    encoded = base64.urlsafe_b64encode(o_uid.encode()).decode()
    signature = _sign(encoded)
    return f"{encoded}.{signature}"


def verify_token(token: str) -> str | None:
    """Return o_uid if token is valid, otherwise None."""
    try:
        encoded, signature = token.split(".", 1)
        if not hmac.compare_digest(_sign(encoded), signature):
            return None
        return base64.urlsafe_b64decode(encoded.encode()).decode()
    except Exception:
        return None


def get_current_owner(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> OwnerUser:
    """FastAPI dependency: verify Bearer token and return OwnerUser."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.split(" ", 1)[1].strip()
    o_uid = verify_token(token)
    if not o_uid:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    owner = db.query(OwnerUser).filter(OwnerUser.o_uid == o_uid).first()
    if not owner:
        raise HTTPException(status_code=401, detail="Owner not found")
    return owner


def get_owned_business_uids(owner: OwnerUser) -> list[str]:
    """Return all business UIDs owned by this owner."""
    uids = [b.business_uid for b in (owner.businesses or [])]
    if owner.business_uid and owner.business_uid not in uids:
        uids.append(owner.business_uid)
    return uids


def require_business_owner(owner: OwnerUser, business_uid: str):
    """Ensure the authenticated owner can only edit one of their own businesses."""
    if business_uid not in get_owned_business_uids(owner):
        raise HTTPException(status_code=403, detail="You can only edit your own business")


def format_owner(owner: OwnerUser) -> dict:
    return {
        "o_uid": owner.o_uid,
        "first_name": owner.first_name or "",
        "middel_name": owner.middel_name or "",
        "last_name": owner.last_name or "",
        "email": owner.email or "",
        "contact": owner.contact or "",
        "whatsapp": owner.whatsapp or "",
        "business_uid": owner.business_uid,
        "business_uids": get_owned_business_uids(owner),
    }
