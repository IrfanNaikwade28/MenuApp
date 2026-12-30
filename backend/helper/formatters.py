import json
from fastapi import Request

from database.models import Business, BusinessReview, MenuSection
from helper.images import get_image_url

TYPE_MAP = {
    "RS": "restaurant",
    "CF": "cafe",
    "BK": "bakery",
}

CUISINE_LIST = [
    {"id": 1, "name": "North Indian", "icon": "categories/north-indian.webp"},
    {"id": 2, "name": "South Indian", "icon": "categories/south-indian.webp"},
    {"id": 3, "name": "Chinese", "icon": "categories/chinese.webp"},
    {"id": 4, "name": "Fast Food", "icon": "categories/fast-food.webp"},
    {"id": 5, "name": "Coffee", "icon": "categories/coffee.webp"},
    {"id": 6, "name": "Bakery", "icon": "categories/bakery.webp"},
]


def parse_item_description(description: str | None) -> dict:
    """Parse item description JSON (or fallback to plain text)."""
    if not description:
        return {"price": 0, "image": None, "text": ""}
    try:
        data = json.loads(description)
        if isinstance(data, dict):
            return {
                "price": data.get("price", 0),
                "image": data.get("image"),
                "text": data.get("text", ""),
            }
    except (json.JSONDecodeError, TypeError):
        pass
    return {"price": 0, "image": None, "text": description}


DAYS_OF_WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


def build_default_schedule(open_duration: dict) -> dict:
    """Ensure every day of the week has open/close/isClosed/break fields."""
    default_open = open_duration.get("open", "")
    default_close = open_duration.get("close", "")
    existing = open_duration.get("schedule") if isinstance(open_duration.get("schedule"), dict) else {}

    schedule = {}
    for day in DAYS_OF_WEEK:
        day_data = existing.get(day) if isinstance(existing.get(day), dict) else {}
        schedule[day] = {
            "open": day_data.get("open", default_open),
            "close": day_data.get("close", default_close),
            "isClosed": bool(day_data.get("isClosed", False)),
            "breakStart": day_data.get("breakStart", ""),
            "breakEnd": day_data.get("breakEnd", ""),
        }
    return schedule


def format_business(business: Business, request: Request) -> dict:
    """Convert a Business DB row into the JSON shape the frontend expects."""
    info = business.info or {}
    open_duration = business.open_duration or {}

    reviews = business.reviews or []
    ratings = [r.rating for r in reviews if r.rating is not None]
    avg_rating = round(sum(ratings) / len(ratings), 1) if ratings else 0

    cuisines = [c.strip() for c in (business.tag or "").split(",") if c.strip()]

    return {
        "id": business.business_uid,
        "business_uid": business.business_uid,
        "slug": info.get("slug", business.business_uid),
        "type": TYPE_MAP.get(business.type, business.type or "restaurant"),
        "name": business.name,
        "tagline": business.description or "",
        "rating": avg_rating,
        "reviewCount": len(reviews),
        "coverImage": get_image_url(request, business.images),
        "address": info.get("address", {}),
        "contact": info.get("contact", {}),
        "legal": info.get("legal", {}),
        "location": {
            "lat": business.lat,
            "lng": business.lng,
        },
        "openingHours": {
            "open": open_duration.get("open", ""),
            "close": open_duration.get("close", ""),
            "isOpen": bool(business.is_open),
            "schedule": build_default_schedule(open_duration),
        },
        "closeReason": business.close_reason,
        "isActive": bool(business.is_active),
        "servesVeg": info.get("servesVeg", True),
        "servesNonVeg": info.get("servesNonVeg", False),
        "cuisines": cuisines,
        "features": info.get("features", []),
    }


def format_menu(business_uid: str, sections: list[MenuSection], request: Request) -> dict:
    """Convert menu_sections + menu_items into { businessId, specialMenu, categories }."""
    special_menu = []
    categories = []

    for section in sections:
        section_images = [
            {"id": idx, "image": get_image_url(request, img), "path": img}
            for idx, img in enumerate(section.images or [], start=1)
        ]

        regular_items = []
        for item in section.items or []:
            meta = parse_item_description(item.description)
            if item.tag == 1:
                special_menu.append(
                    {
                        "id": item.item_uid,
                        "name": item.name,
                        "price": meta["price"],
                        "image": get_image_url(request, meta["image"]),
                        "imagePath": meta["image"],
                    }
                )
            else:
                regular_items.append(
                    {
                        "id": item.item_uid,
                        "name": item.name,
                        "price": meta["price"],
                    }
                )

        if regular_items or section.sequence != 0:
            categories.append(
                {
                    "id": section.section_uid,
                    "name": section.name,
                    "categoryImages": section_images,
                    "items": regular_items,
                }
            )

    return {
        "businessId": business_uid,
        "specialMenu": special_menu,
        "categories": categories,
    }


def format_review(review: BusinessReview) -> dict:
    """Convert a BusinessReview DB row into a clean JSON dict."""
    return {
        "id": review.review_uid,
        "business_uid": review.business_uid,
        "section_uid": review.section_uid,
        "item_uid": review.item_uid,
        "rating": review.rating,
        "review": review.review,
        "timestamp": review.timestamp.isoformat() if review.timestamp else None,
        "u_uid": review.u_uid,
    }


def format_cuisines(request: Request) -> list[dict]:
    """Return cuisine cards with image URLs pointing to /uploads/categories/."""
    return [
        {
            "id": cuisine["id"],
            "name": cuisine["name"],
            "icon": get_image_url(request, cuisine["icon"]),
        }
        for cuisine in CUISINE_LIST
    ]
