import io
import re
import uuid
from pathlib import Path

from fastapi import HTTPException, Request, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

UPLOADS_DIR = Path(__file__).resolve().parent.parent / "uploads"
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
ALLOWED_FOLDERS = {"businesses", "categories", "items"}
MAX_IMAGE_SIZE_BYTES = 500 * 1024  # 500 KB
WEBP_QUALITY = 85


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


def _convert_to_webp(content: bytes) -> bytes:
    """Decode uploaded image bytes and re-encode them as WebP."""
    try:
        with Image.open(io.BytesIO(content)) as img:
            img = ImageOps.exif_transpose(img)
            has_alpha = img.mode in ("RGBA", "LA", "PA") or (
                img.mode == "P" and "transparency" in img.info
            )
            converted = img.convert("RGBA" if has_alpha else "RGB")

            output = io.BytesIO()
            converted.save(output, format="WEBP", quality=WEBP_QUALITY, method=6)
            return output.getvalue()
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image file.",
        ) from exc


def save_business_image(business_uid: str, upload: UploadFile, folder: str = "businesses") -> str:
    """Convert an uploaded image to WebP and store it under uploads/{business_uid}/{folder}/."""
    if folder not in ALLOWED_FOLDERS:
        folder = "businesses"

    ext = Path(upload.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image type '{ext}'. Use png, jpg, jpeg, webp, or gif.",
        )

    content = upload.file.read(MAX_IMAGE_SIZE_BYTES + 1)
    if len(content) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Image size must be 500 KB or less.",
        )

    webp_bytes = _convert_to_webp(content)

    # Keep only safe chars from business_uid and add unique uuid filename
    safe_biz = re.sub(r"[^a-zA-Z0-9_-]", "_", business_uid)
    filename = f"{uuid.uuid4().hex[:12]}.webp"

    target_dir = UPLOADS_DIR / safe_biz / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / filename
    target_path.write_bytes(webp_bytes)

    return f"{safe_biz}/{folder}/{filename}"


def delete_business_image(business_uid: str, image_path: str | None) -> bool:
    """Safely delete an image file if it lives inside uploads/{business_uid}/."""
    if not image_path:
        return False
    if image_path.startswith("http://") or image_path.startswith("https://"):
        return False

    clean_path = image_path.lstrip("/")
    if clean_path.startswith("uploads/"):
        clean_path = clean_path[len("uploads/"):]

    safe_biz = re.sub(r"[^a-zA-Z0-9_-]", "_", business_uid)
    biz_root = (UPLOADS_DIR / safe_biz).resolve()
    target_path = (UPLOADS_DIR / clean_path).resolve()

    # Only allow deleting files strictly inside this business's own upload folder
    try:
        target_path.relative_to(biz_root)
    except ValueError:
        return False

    if target_path.is_file():
        target_path.unlink()
        return True
    return False
