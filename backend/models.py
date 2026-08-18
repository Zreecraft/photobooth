from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    banner_path = Column(String(500), nullable=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    templates = relationship("Template", back_populates="category", cascade="all, delete-orphan")


class Template(Base):
    __tablename__ = "templates"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    paper_size_label = Column(String(100), nullable=True)
    paper_width = Column(Integer, default=1200)
    paper_height = Column(Integer, default=1800)
    orientation = Column(String(20), default="portrait")
    photo_slots = Column(Integer, default=4)
    ai_prompt = Column(Text, nullable=True)
    ai_provider = Column(String(50), nullable=True)
    bg_image_path = Column(String(500), nullable=True)
    frame_image_path = Column(String(500), nullable=True)
    thumbnail_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    category = relationship("Category", back_populates="templates")
    elements = relationship("TemplateElement", back_populates="template", cascade="all, delete-orphan")


class TemplateElement(Base):
    __tablename__ = "template_elements"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    template_id = Column(Integer, ForeignKey("templates.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(50), nullable=False)
    x = Column(Integer, default=0)
    y = Column(Integer, default=0)
    width = Column(Integer, default=200)
    height = Column(Integer, default=200)
    rotation = Column(Integer, default=0)
    sort_order = Column(Integer, default=0)
    props_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    template = relationship("Template", back_populates="elements")
