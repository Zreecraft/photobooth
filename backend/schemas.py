from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class CategoryCreate(BaseModel):
    name: str
    sort_order: Optional[int] = 0


class CategoryResponse(BaseModel):
    id: int
    name: str
    banner_path: Optional[str] = None
    sort_order: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ElementData(BaseModel):
    id: Optional[str] = None
    type: str
    x: int = 0
    y: int = 0
    width: int = 200
    height: int = 200
    rotation: int = 0
    sort_order: int = 0
    props_json: Optional[dict] = None


class TemplateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    paper_size_label: Optional[str] = None
    paper_width: Optional[int] = 1200
    paper_height: Optional[int] = 1800
    orientation: Optional[str] = "portrait"
    photo_slots: Optional[int] = 4
    ai_prompt: Optional[str] = None
    ai_provider: Optional[str] = None
    bg_image_path: Optional[str] = None
    frame_image_path: Optional[str] = None
    thumbnail_path: Optional[str] = None
    bg_image_data: Optional[str] = None
    frame_image_data: Optional[str] = None
    thumbnail_data: Optional[str] = None
    elements: Optional[List[ElementData]] = None


class TemplateResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    paper_size_label: Optional[str] = None
    paper_width: int
    paper_height: int
    orientation: str
    photo_slots: int
    ai_prompt: Optional[str] = None
    ai_provider: Optional[str] = None
    bg_image_path: Optional[str] = None
    frame_image_path: Optional[str] = None
    thumbnail_path: Optional[str] = None
    elements: List[dict] = []
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AIGenerateRequest(BaseModel):
    prompt: str
    width: int = 1200
    height: int = 1800
    orientation: str = "portrait"
    photo_slots: int = 4
    style: Optional[str] = None
    theme: Optional[str] = None
    colors: Optional[List[str]] = None
    mood: Optional[str] = None
    decorations: Optional[List[str]] = None


class AIGenerateResponse(BaseModel):
    image_url: str
    elements: List[dict] = []
    prompt_used: str
