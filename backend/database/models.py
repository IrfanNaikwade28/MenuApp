from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from database.db import Base


# -------- Level 1 --------

class OwnerUser(Base):
    __tablename__ = "o_user"

    o_uid = Column(String(32), primary_key=True, index=True)
    first_name = Column(String(50), nullable=True)
    middel_name = Column(String(50), nullable=True)  # matches diagram spelling
    last_name = Column(String(50), nullable=True)
    email = Column(String(254), unique=True, nullable=True)
    contact = Column(String(12), nullable=True)
    whatsapp = Column(String(12), nullable=True)
    business_uid = Column(String(34), nullable=True)

    businesses = relationship("Business", back_populates="owner")


class Business(Base):
    __tablename__ = "businesses"

    business_uid = Column(String(34), primary_key=True, index=True)
    o_uid = Column(String(32), ForeignKey("o_user.o_uid"), nullable=True)
    name = Column(String(50), nullable=True)
    type = Column(String(2), nullable=True)  # RS=restaurant, CF=cafe, BK=bakery
    description = Column(String(50), nullable=True)
    tag = Column(String(254), nullable=True)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    open_duration = Column(JSON, nullable=True)
    info = Column(JSON, nullable=True)
    images = Column(String(164), nullable=True)
    is_open = Column(Boolean, nullable=True, default=True)
    close_reason = Column(Text, nullable=True)
    is_active = Column(Boolean, nullable=True, default=True)

    owner = relationship("OwnerUser", back_populates="businesses")
    sections = relationship(
        "MenuSection",
        back_populates="business",
        order_by="MenuSection.sequence",
    )
    reviews = relationship("BusinessReview", back_populates="business")


# -------- Level 2 --------

class MenuSection(Base):
    __tablename__ = "menu_sections"

    section_uid = Column(String(37), primary_key=True, index=True)
    business_uid = Column(String(34), ForeignKey("businesses.business_uid"), nullable=True)
    name = Column(String(250), nullable=True)
    images = Column(JSON, nullable=True)
    sequence = Column(Integer, nullable=True, default=0)

    business = relationship("Business", back_populates="sections")
    items = relationship("MenuItem", back_populates="section")


class MenuItem(Base):
    __tablename__ = "menu_items"

    item_uid = Column(String(40), primary_key=True, index=True)
    section_uid = Column(String(37), ForeignKey("menu_sections.section_uid"), nullable=True)
    name = Column(String(250), nullable=True)
    description = Column(String(516), nullable=True)  # JSON string like {"price": 280}
    tag = Column(Integer, nullable=True, default=0)  # 1 = Today's Special, 0 = regular

    section = relationship("MenuSection", back_populates="items")


class BusinessReview(Base):
    __tablename__ = "business_review"

    review_uid = Column(String(45), primary_key=True, index=True)
    business_uid = Column(String(34), ForeignKey("businesses.business_uid"), nullable=True)
    section_uid = Column(String(37), ForeignKey("menu_sections.section_uid"), nullable=True)
    item_uid = Column(String(40), ForeignKey("menu_items.item_uid"), nullable=True)
    rating = Column(Float, nullable=True)
    review = Column(String(1000), nullable=True)
    timestamp = Column(DateTime, nullable=True)
    u_uid = Column(String(32), nullable=True)

    business = relationship("Business", back_populates="reviews")
