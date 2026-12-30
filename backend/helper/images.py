import re
import uuid
from pathlib import Path

from fastapi import HTTPException, Request, UploadFile

UPLOADS_DIR = Path(__file__).resolve().parent.parent / "uploads"
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
ALLOWED_FOLDERS = {"businesses", "menu", "categories"}
MAX_IMAGE_SIZE_BYTES = 500 * 1024  # 500 KB


def get_image_url(request: Request, image_path: str | None) -> str:
    """Turn a relative path inside /backend/uploads/ into a full URL."""
    if not image_path:
        return ""
    if image_path.startswith("http://") or image_path.startswith("https://"):
        return image_path

    clean_path = image_path.lstrip("/")
    if clean_path.startswith("uploads/"):
        clean_path = clean_path[len("uploads/"):]

    base_url = str(request.base_url).rstrip("/")
    return f"{base_url}/uploads/{clean_path}"


def save_business_image(business_uid: str, upload: UploadFile, folder: str = "businesses") -> str:
    """Save an uploaded image with a unique name prefixed by business_uid."""
    if folder not in ALLOWED_FOLDERS:
        folder = "businesses"

    ext = Path(upload.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image type '{ext}'. Use png, jpg, jpeg, webp, or gif.",
        )

    # Keep only safe chars from business_uid and add short uuid so names never collide
    safe_biz = re.sub(r"[^a-zA-Z0-9_-]", "_", business_uid)
    filename = f"{safe_biz}_{uuid.uuid4().hex[:8]}{ext}"

    target_dir = UPLOADS_DIR / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / filename

    content = upload.file.read(MAX_IMAGE_SIZE_BYTES + 1)
    if len(content) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Image size must be 500 KB or less.",
        )

    target_path.write_bytes(content)

    return f"{folder}/{filename}"
