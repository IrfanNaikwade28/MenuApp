import json
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database.db import get_db
from database.models import Business, BusinessReview, MenuItem, MenuSection, OwnerUser
from database.seed import seed_database
from helper.auth import (
    DEMO_OWNER_PASSWORD,
    create_token,
    format_owner,
    get_current_owner,
    get_owned_business_uids,
    require_business_owner,
)
from helper.formatters import (
    format_business,
    format_cuisines,
    format_menu,
    format_review,
    parse_item_description,
)
from helper.images import delete_business_image, get_image_url, save_business_image

UPLOADS_DIR = Path(__file__).resolve().parent / "uploads"
MAX_SECTION_IMAGES = 5
MAX_SPECIAL_ITEMS = 5


def _collect_business_image_paths(db: Session, business_uid: str) -> set[str]:
    """Collect all image paths currently referenced by a business, its sections, and its items."""
    paths: set[str] = set()
    biz = db.query(Business).filter(Business.business_uid == business_uid).first()
    if biz and biz.images:
        paths.add(biz.images)

    sections = db.query(MenuSection).filter(MenuSection.business_uid == business_uid).all()
    section_uids = []
    for sec in sections:
        section_uids.append(sec.section_uid)
        for img in sec.images or []:
            if img:
                paths.add(img)

    if section_uids:
        items = db.query(MenuItem).filter(MenuItem.section_uid.in_(section_uids)).all()
        for it in items:
            meta = parse_item_description(it.description)
            if meta.get("image"):
                paths.add(meta["image"])

    return paths


def _cleanup_unused_images(db: Session, business_uid: str, candidate_paths: set[str]) -> None:
    """Delete candidate image files that are no longer referenced anywhere in this business."""
    if not candidate_paths:
        return
    still_used = _collect_business_image_paths(db, business_uid)
    for path in candidate_paths - still_used:
        delete_business_image(business_uid, path)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


# -------- Request Body Schemas --------

class OwnerLoginRequest(BaseModel):
    email: str
    password: str


class BusinessUpdateRequest(BaseModel):
    name: str | None = None
    tagline: str | None = None
    cuisines: list[str] | None = None
    coverImagePath: str | None = None
    address: dict[str, Any] | None = None
    contact: dict[str, Any] | None = None
    legal: dict[str, Any] | None = None
    openingHours: dict[str, Any] | None = None
    features: list[str] | None = None
    servesVeg: bool | None = None
    servesNonVeg: bool | None = None
    closeReason: str | None = None


class SectionCreateRequest(BaseModel):
    name: str
    images: list[str] | None = None


class SectionUpdateRequest(BaseModel):
    name: str | None = None
    images: list[str] | None = None


class SectionReorderRequest(BaseModel):
    sectionIds: list[str]


class ItemCreateRequest(BaseModel):
    name: str
    price: float | int = 0
    image: str | None = None
    tag: int = 0  # 1 = Today's Special, 0 = regular


class ItemUpdateRequest(BaseModel):
    name: str | None = None
    price: float | int | None = None
    image: str | None = None
    tag: int | None = None


class FullBusinessSaveRequest(BaseModel):
    business: dict[str, Any] | None = None
    specialMenu: list[dict[str, Any]] | None = None
    categories: list[dict[str, Any]] | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_database()
    yield


app = FastAPI(title="MyMenu API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve all images from /backend/uploads/ at /uploads/...
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")


# -------- Public Preview Routes --------

@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/cuisines")
def get_cuisines(request: Request):
    return format_cuisines(request)


@app.get("/api/businesses")
def get_businesses(request: Request, db: Session = Depends(get_db)):
    businesses = db.query(Business).filter(Business.is_active == True).all()  # noqa: E712
    return [format_business(b, request) for b in businesses]


@app.get("/api/businesses/{business_uid}")
def get_business_by_id(business_uid: str, request: Request, db: Session = Depends(get_db)):
    business = (
        db.query(Business)
        .filter(Business.business_uid == business_uid, Business.is_active == True)  # noqa: E712
        .first()
    )
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")
    return format_business(business, request)


@app.get("/api/menus")
def get_menus(request: Request, db: Session = Depends(get_db)):
    businesses = db.query(Business).filter(Business.is_active == True).all()  # noqa: E712
    result = []
    for business in businesses:
        sections = (
            db.query(MenuSection)
            .filter(MenuSection.business_uid == business.business_uid)
            .order_by(MenuSection.sequence)
            .all()
        )
        result.append(format_menu(business.business_uid, sections, request))
    return result


@app.get("/api/menus/{business_uid}")
def get_menu_by_business(business_uid: str, request: Request, db: Session = Depends(get_db)):
    business = db.query(Business).filter(Business.business_uid == business_uid).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    # Snapshot all image paths before applying edits so removed files can be deleted after commit
    old_image_paths = _collect_business_image_paths(db, business_uid)

    sections = (
        db.query(MenuSection)
        .filter(MenuSection.business_uid == business_uid)
        .order_by(MenuSection.sequence)
        .all()
    )
    return format_menu(business_uid, sections, request)


@app.get("/api/businesses/{business_uid}/reviews")
def get_business_reviews(business_uid: str, db: Session = Depends(get_db)):
    reviews = (
        db.query(BusinessReview)
        .filter(BusinessReview.business_uid == business_uid)
        .all()
    )
    return [format_review(r) for r in reviews]


# -------- Basic Owner Auth (Temporary — will be replaced by WorkOS) --------

@app.post("/api/auth/owner/login")
def owner_login(body: OwnerLoginRequest, db: Session = Depends(get_db)):
    owner = (
        db.query(OwnerUser)
        .filter(OwnerUser.email == body.email.strip().lower())
        .first()
    )
    if not owner or body.password != DEMO_OWNER_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "token": create_token(owner.o_uid),
        "owner": format_owner(owner),
    }


@app.get("/api/auth/owner/me")
def owner_me(owner: OwnerUser = Depends(get_current_owner)):
    return format_owner(owner)


@app.get("/api/owner/businesses")
def get_owner_businesses(
    request: Request,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    """Return all businesses owned by the logged-in owner."""
    uids = get_owned_business_uids(owner)
    if not uids:
        return []
    businesses = (
        db.query(Business)
        .filter(Business.business_uid.in_(uids))
        .all()
    )
    return [format_business(b, request) for b in businesses]


# -------- Owner Upload Route (unique filename with business_uid) --------

@app.post("/api/uploads/{business_uid}")
def upload_image(
    business_uid: str,
    request: Request,
    file: UploadFile = File(...),
    folder: str = Query(default="businesses"),
    owner: OwnerUser = Depends(get_current_owner),
):
    require_business_owner(owner, business_uid)
    relative_path = save_business_image(business_uid, file, folder=folder)
    return {
        "path": relative_path,
        "url": get_image_url(request, relative_path),
    }


# -------- Owner Business Edit Route --------

@app.put("/api/businesses/{business_uid}")
def update_business(
    business_uid: str,
    body: BusinessUpdateRequest,
    request: Request,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    require_business_owner(owner, business_uid)

    business = db.query(Business).filter(Business.business_uid == business_uid).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    # Snapshot all image paths before applying edits so removed files can be deleted after commit
    old_image_paths = _collect_business_image_paths(db, business_uid)

    if body.name is not None:
        business.name = body.name.strip()
    if body.tagline is not None:
        business.description = body.tagline.strip()
    if body.cuisines is not None:
        business.tag = ",".join(c.strip() for c in body.cuisines if c.strip())
    if body.coverImagePath is not None:
        business.images = body.coverImagePath
    if body.closeReason is not None:
        business.close_reason = body.closeReason

    if body.openingHours is not None:
        current_hours = dict(business.open_duration or {})
        if "open" in body.openingHours:
            current_hours["open"] = body.openingHours["open"]
        if "close" in body.openingHours:
            current_hours["close"] = body.openingHours["close"]
        if "schedule" in body.openingHours and isinstance(body.openingHours["schedule"], dict):
            current_hours["schedule"] = body.openingHours["schedule"]
            # Keep top-level open/close synced with the first open day if not explicitly passed
            if "open" not in body.openingHours or "close" not in body.openingHours:
                for day in ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]:
                    d = body.openingHours["schedule"].get(day) or {}
                    if not d.get("isClosed") and (d.get("open") or d.get("close")):
                        current_hours["open"] = d.get("open", current_hours.get("open", ""))
                        current_hours["close"] = d.get("close", current_hours.get("close", ""))
                        break
        business.open_duration = current_hours
        if "isOpen" in body.openingHours:
            business.is_open = bool(body.openingHours["isOpen"])

    # Update JSON info fields cleanly
    info = dict(business.info or {})
    if body.address is not None:
        info["address"] = {**(info.get("address") or {}), **body.address}
    if body.contact is not None:
        info["contact"] = {**(info.get("contact") or {}), **body.contact}
    # Legal info (Legal Name, GST Number, FSSAI License No.) is admin-only — ignored for owners
    if body.features is not None:
        info["features"] = [f.strip() for f in body.features if f.strip()]
    if body.servesVeg is not None:
        info["servesVeg"] = body.servesVeg
    if body.servesNonVeg is not None:
        info["servesNonVeg"] = body.servesNonVeg
    business.info = info

    db.commit()
    db.refresh(business)
    return format_business(business, request)


@app.put("/api/businesses/{business_uid}/full")
def save_business_full(
    business_uid: str,
    body: FullBusinessSaveRequest,
    request: Request,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    """Save all owner edits (business info, specials, sections, items, order) in one transaction."""
    require_business_owner(owner, business_uid)

    business = db.query(Business).filter(Business.business_uid == business_uid).first()
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")

    # Snapshot all image paths before applying edits so removed files can be deleted after commit
    old_image_paths = _collect_business_image_paths(db, business_uid)

    # 1. Update editable business fields (legal info stays admin-only)
    if body.business:
        b = body.business
        if "name" in b and b["name"] is not None:
            business.name = str(b["name"]).strip()
        if "tagline" in b and b["tagline"] is not None:
            business.description = str(b["tagline"]).strip()
        if "cuisines" in b and isinstance(b["cuisines"], list):
            business.tag = ",".join(str(c).strip() for c in b["cuisines"] if str(c).strip())
        if b.get("coverImagePath"):
            business.images = b["coverImagePath"]

        if isinstance(b.get("openingHours"), dict):
            oh = b["openingHours"]
            current_hours = dict(business.open_duration or {})
            if "open" in oh:
                current_hours["open"] = oh["open"]
            if "close" in oh:
                current_hours["close"] = oh["close"]
            if isinstance(oh.get("schedule"), dict):
                current_hours["schedule"] = oh["schedule"]
                for day in ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]:
                    d = oh["schedule"].get(day) or {}
                    if not d.get("isClosed") and (d.get("open") or d.get("close")):
                        current_hours["open"] = d.get("open", current_hours.get("open", ""))
                        current_hours["close"] = d.get("close", current_hours.get("close", ""))
                        break
            business.open_duration = current_hours
            if "isOpen" in oh:
                business.is_open = bool(oh["isOpen"])

        info = dict(business.info or {})
        if isinstance(b.get("address"), dict):
            info["address"] = {**(info.get("address") or {}), **b["address"]}
        if isinstance(b.get("features"), list):
            info["features"] = [str(f).strip() for f in b["features"] if str(f).strip()]
        business.info = info

    # 2. Sync Today's Special items (stored in sequence == 0 section with tag == 1)
    if body.specialMenu is not None:
        if len(body.specialMenu) > MAX_SPECIAL_ITEMS:
            raise HTTPException(
                status_code=400,
                detail=f"Maximum {MAX_SPECIAL_ITEMS} special menu items allowed.",
            )
        special_section = (
            db.query(MenuSection)
            .filter(MenuSection.business_uid == business_uid, MenuSection.sequence == 0)
            .first()
        )
        if not special_section and body.specialMenu:
            special_section = MenuSection(
                section_uid=f"{business_uid}_special",
                business_uid=business_uid,
                name="Today's Special",
                images=[],
                sequence=0,
            )
            db.add(special_section)
            db.flush()

        if special_section:
            existing_specials = {
                it.item_uid: it
                for it in db.query(MenuItem)
                .filter(MenuItem.section_uid == special_section.section_uid, MenuItem.tag == 1)
                .all()
            }
            kept_special_ids = set()
            for sp in body.specialMenu:
                sp_id = sp.get("id")
                meta = {"price": sp.get("price", 0)}
                if sp.get("imagePath"):
                    meta["image"] = sp["imagePath"]

                if sp_id and sp_id in existing_specials:
                    item = existing_specials[sp_id]
                    item.name = str(sp.get("name", "")).strip()
                    item.description = json.dumps(meta)
                    item.tag = 1
                    kept_special_ids.add(sp_id)
                else:
                    new_id = f"{business_uid}_sp_{uuid.uuid4().hex[:6]}"
                    db.add(
                        MenuItem(
                            item_uid=new_id,
                            section_uid=special_section.section_uid,
                            name=str(sp.get("name", "")).strip(),
                            description=json.dumps(meta),
                            tag=1,
                        )
                    )
                    kept_special_ids.add(new_id)

            for old_id, old_item in existing_specials.items():
                if old_id not in kept_special_ids:
                    db.delete(old_item)

    # 3. Sync menu sections & regular items (sequence >= 1)
    if body.categories is not None:
        existing_sections = {
            s.section_uid: s
            for s in db.query(MenuSection)
            .filter(MenuSection.business_uid == business_uid, MenuSection.sequence != 0)
            .all()
        }
        kept_section_ids = set()

        for seq_idx, cat in enumerate(body.categories, start=1):
            cat_id = cat.get("id")
            image_paths = [
                img.get("path") if isinstance(img, dict) else img
                for img in (cat.get("images") or cat.get("categoryImages") or [])
            ]
            image_paths = [p for p in image_paths if p]
            if len(image_paths) > MAX_SECTION_IMAGES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Maximum {MAX_SECTION_IMAGES} images allowed per menu section.",
                )

            if cat_id and cat_id in existing_sections:
                section = existing_sections[cat_id]
                section.name = str(cat.get("name", "")).strip()
                section.images = image_paths
                section.sequence = seq_idx
                kept_section_ids.add(cat_id)
            else:
                new_sec_id = f"{business_uid}_sec_{uuid.uuid4().hex[:8]}"
                section = MenuSection(
                    section_uid=new_sec_id,
                    business_uid=business_uid,
                    name=str(cat.get("name", "")).strip(),
                    images=image_paths,
                    sequence=seq_idx,
                )
                db.add(section)
                db.flush()
                kept_section_ids.add(new_sec_id)

            existing_items = {
                it.item_uid: it
                for it in db.query(MenuItem)
                .filter(MenuItem.section_uid == section.section_uid, MenuItem.tag != 1)
                .all()
            }
            kept_item_ids = set()

            for it_data in cat.get("items") or []:
                it_id = it_data.get("id")
                meta = {"price": it_data.get("price", 0)}
                if it_id and it_id in existing_items:
                    item = existing_items[it_id]
                    item.name = str(it_data.get("name", "")).strip()
                    item.description = json.dumps(meta)
                    kept_item_ids.add(it_id)
                else:
                    new_it_id = f"{section.section_uid}_item_{uuid.uuid4().hex[:6]}"
                    db.add(
                        MenuItem(
                            item_uid=new_it_id,
                            section_uid=section.section_uid,
                            name=str(it_data.get("name", "")).strip(),
                            description=json.dumps(meta),
                            tag=0,
                        )
                    )
                    kept_item_ids.add(new_it_id)

            for old_it_id, old_it in existing_items.items():
                if old_it_id not in kept_item_ids:
                    db.delete(old_it)

        for old_sec_id, old_sec in existing_sections.items():
            if old_sec_id not in kept_section_ids:
                db.query(MenuItem).filter(MenuItem.section_uid == old_sec_id).delete()
                db.delete(old_sec)

    db.commit()
    db.refresh(business)

    # Delete any files that were removed or replaced during this save
    _cleanup_unused_images(db, business_uid, old_image_paths)

    sections = (
        db.query(MenuSection)
        .filter(MenuSection.business_uid == business_uid)
        .order_by(MenuSection.sequence)
        .all()
    )
    return {
        "business": format_business(business, request),
        "menu": format_menu(business_uid, sections, request),
    }


# -------- Owner Menu Section & Item CRUD --------

@app.post("/api/businesses/{business_uid}/sections")
def create_section(
    business_uid: str,
    body: SectionCreateRequest,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    require_business_owner(owner, business_uid)

    if len(body.images or []) > MAX_SECTION_IMAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_SECTION_IMAGES} images allowed per menu section.",
        )

    count = db.query(MenuSection).filter(MenuSection.business_uid == business_uid).count()
    section = MenuSection(
        section_uid=f"{business_uid}_sec_{uuid.uuid4().hex[:8]}",
        business_uid=business_uid,
        name=body.name.strip(),
        images=body.images or [],
        sequence=count + 1,
    )
    db.add(section)
    db.commit()
    return {"id": section.section_uid, "name": section.name}


@app.put("/api/businesses/{business_uid}/sections/reorder")
def reorder_sections(
    business_uid: str,
    body: SectionReorderRequest,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    require_business_owner(owner, business_uid)

    sections = (
        db.query(MenuSection)
        .filter(MenuSection.business_uid == business_uid)
        .all()
    )
    section_map = {s.section_uid: s for s in sections}

    for idx, section_uid in enumerate(body.sectionIds, start=1):
        if section_uid in section_map:
            section_map[section_uid].sequence = idx

    db.commit()
    return {"reordered": body.sectionIds}


@app.put("/api/sections/{section_uid}")
def update_section(
    section_uid: str,
    body: SectionUpdateRequest,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    section = db.query(MenuSection).filter(MenuSection.section_uid == section_uid).first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    require_business_owner(owner, section.business_uid)

    old_images = set(section.images or [])
    if body.name is not None:
        section.name = body.name.strip()
    if body.images is not None:
        if len(body.images) > MAX_SECTION_IMAGES:
            raise HTTPException(
                status_code=400,
                detail=f"Maximum {MAX_SECTION_IMAGES} images allowed per menu section.",
            )
        section.images = body.images

    db.commit()
    if body.images is not None:
        _cleanup_unused_images(db, section.business_uid, old_images)
    return {"id": section.section_uid, "name": section.name, "images": section.images or []}


@app.delete("/api/sections/{section_uid}")
def delete_section(
    section_uid: str,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    section = db.query(MenuSection).filter(MenuSection.section_uid == section_uid).first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    require_business_owner(owner, section.business_uid)

    business_uid = section.business_uid
    old_images = set(section.images or [])
    for it in db.query(MenuItem).filter(MenuItem.section_uid == section_uid).all():
        meta = parse_item_description(it.description)
        if meta.get("image"):
            old_images.add(meta["image"])

    db.query(MenuItem).filter(MenuItem.section_uid == section_uid).delete()
    db.delete(section)
    db.commit()
    _cleanup_unused_images(db, business_uid, old_images)
    return {"deleted": section_uid}


@app.post("/api/sections/{section_uid}/items")
def create_item(
    section_uid: str,
    body: ItemCreateRequest,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    section = db.query(MenuSection).filter(MenuSection.section_uid == section_uid).first()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    require_business_owner(owner, section.business_uid)

    meta = {"price": body.price}
    if body.image:
        meta["image"] = body.image

    item = MenuItem(
        item_uid=f"{section_uid}_item_{uuid.uuid4().hex[:6]}",
        section_uid=section_uid,
        name=body.name.strip(),
        description=json.dumps(meta),
        tag=body.tag,
    )
    db.add(item)
    db.commit()
    return {"id": item.item_uid, "name": item.name, "price": body.price}


@app.post("/api/businesses/{business_uid}/special-items")
def create_special_item(
    business_uid: str,
    body: ItemCreateRequest,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    """Shortcut to add a Today's Special item (creates the special section if needed)."""
    require_business_owner(owner, business_uid)

    special_section = (
        db.query(MenuSection)
        .filter(MenuSection.business_uid == business_uid, MenuSection.sequence == 0)
        .first()
    )
    if not special_section:
        special_section = MenuSection(
            section_uid=f"{business_uid}_special",
            business_uid=business_uid,
            name="Today's Special",
            images=[],
            sequence=0,
        )
        db.add(special_section)
        db.commit()
        db.refresh(special_section)

    existing_special_count = (
        db.query(MenuItem)
        .filter(MenuItem.section_uid == special_section.section_uid, MenuItem.tag == 1)
        .count()
    )
    if existing_special_count >= MAX_SPECIAL_ITEMS:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_SPECIAL_ITEMS} special menu items allowed.",
        )

    meta = {"price": body.price}
    if body.image:
        meta["image"] = body.image

    item = MenuItem(
        item_uid=f"{business_uid}_sp_{uuid.uuid4().hex[:6]}",
        section_uid=special_section.section_uid,
        name=body.name.strip(),
        description=json.dumps(meta),
        tag=1,
    )
    db.add(item)
    db.commit()
    return {"id": item.item_uid, "name": item.name, "price": body.price}


@app.put("/api/items/{item_uid}")
def update_item(
    item_uid: str,
    body: ItemUpdateRequest,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    item = db.query(MenuItem).filter(MenuItem.item_uid == item_uid).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    section = db.query(MenuSection).filter(MenuSection.section_uid == item.section_uid).first()
    if section:
        require_business_owner(owner, section.business_uid)

    meta = parse_item_description(item.description)
    old_images = {meta["image"]} if meta.get("image") else set()
    if body.name is not None:
        item.name = body.name.strip()
    if body.price is not None:
        meta["price"] = body.price
    if body.image is not None:
        meta["image"] = body.image
    if body.tag is not None:
        item.tag = body.tag

    item.description = json.dumps({"price": meta["price"], **({"image": meta["image"]} if meta.get("image") else {})})
    db.commit()
    if section and body.image is not None:
        _cleanup_unused_images(db, section.business_uid, old_images)
    return {"id": item.item_uid, "name": item.name, "price": meta["price"]}


@app.delete("/api/items/{item_uid}")
def delete_item(
    item_uid: str,
    owner: OwnerUser = Depends(get_current_owner),
    db: Session = Depends(get_db),
):
    item = db.query(MenuItem).filter(MenuItem.item_uid == item_uid).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    section = db.query(MenuSection).filter(MenuSection.section_uid == item.section_uid).first()
    if section:
        require_business_owner(owner, section.business_uid)

    meta = parse_item_description(item.description)
    old_images = {meta["image"]} if meta.get("image") else set()
    db.delete(item)
    db.commit()
    if section:
        _cleanup_unused_images(db, section.business_uid, old_images)
    return {"deleted": item_uid}
