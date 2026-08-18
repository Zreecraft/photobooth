import os, base64
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Template, TemplateElement
from schemas import TemplateCreate, TemplateResponse
from config import UPLOAD_DIR

router = APIRouter(prefix="/api/templates", tags=["Templates"])


def _save_base64_image(b64_data: str, prefix: str) -> str:
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f"{prefix}_{int(__import__('time').time()*1000)}.png"
    filepath = os.path.join(UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(base64.b64decode(b64_data))
    return filename


def _template_to_response(t: Template) -> TemplateResponse:
    elements = []
    for e in sorted(t.elements, key=lambda x: x.sort_order or 0):
        elements.append({
            "id": str(e.id),
            "type": e.type,
            "x": e.x,
            "y": e.y,
            "width": e.width,
            "height": e.height,
            "rotation": e.rotation,
            "sort_order": e.sort_order,
            "props_json": e.props_json or {},
        })
    return TemplateResponse(
        id=t.id,
        name=t.name,
        description=t.description,
        category_id=t.category_id,
        category_name=t.category.name if t.category else None,
        paper_size_label=t.paper_size_label,
        paper_width=t.paper_width,
        paper_height=t.paper_height,
        orientation=t.orientation,
        photo_slots=t.photo_slots,
        ai_prompt=t.ai_prompt,
        ai_provider=t.ai_provider,
        bg_image_path=t.bg_image_path,
        frame_image_path=t.frame_image_path,
        thumbnail_path=t.thumbnail_path,
        elements=elements,
        created_at=t.created_at,
        updated_at=t.updated_at,
    )


@router.get("", response_model=list[TemplateResponse])
def list_templates(db: Session = Depends(get_db)):
    tpls = db.query(Template).order_by(Template.updated_at.desc()).all()
    return [_template_to_response(t) for t in tpls]


@router.get("/{tpl_id}", response_model=TemplateResponse)
def get_template(tpl_id: int, db: Session = Depends(get_db)):
    t = db.query(Template).filter(Template.id == tpl_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template tidak ditemukan")
    return _template_to_response(t)


@router.post("", response_model=TemplateResponse)
def create_template(body: TemplateCreate, db: Session = Depends(get_db)):
    bg_path = body.bg_image_path
    frame_path = body.frame_image_path
    thumb_path = body.thumbnail_path

    if body.bg_image_data:
        bg_path = _save_base64_image(body.bg_image_data, "bg")
    if body.frame_image_data:
        frame_path = _save_base64_image(body.frame_image_data, "frame")
    if body.thumbnail_data:
        thumb_path = _save_base64_image(body.thumbnail_data, "thumb")

    t = Template(
        category_id=body.category_id,
        name=body.name,
        description=body.description,
        paper_size_label=body.paper_size_label,
        paper_width=body.paper_width or 1200,
        paper_height=body.paper_height or 1800,
        orientation=body.orientation or "portrait",
        photo_slots=body.photo_slots or 4,
        ai_prompt=body.ai_prompt,
        ai_provider=body.ai_provider,
        bg_image_path=bg_path,
        frame_image_path=frame_path,
        thumbnail_path=thumb_path,
    )
    db.add(t)
    db.flush()

    if body.elements:
        for idx, el in enumerate(body.elements):
            db.add(TemplateElement(
                template_id=t.id,
                type=el.type,
                x=el.x,
                y=el.y,
                width=el.width,
                height=el.height,
                rotation=el.rotation,
                sort_order=el.sort_order or idx,
                props_json=el.props_json,
            ))
    db.commit()
    db.refresh(t)
    return _template_to_response(t)


@router.put("/{tpl_id}", response_model=TemplateResponse)
def update_template(tpl_id: int, body: TemplateCreate, db: Session = Depends(get_db)):
    t = db.query(Template).filter(Template.id == tpl_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template tidak ditemukan")

    t.name = body.name
    t.description = body.description
    t.category_id = body.category_id
    t.paper_size_label = body.paper_size_label
    t.paper_width = body.paper_width or t.paper_width
    t.paper_height = body.paper_height or t.paper_height
    t.orientation = body.orientation or t.orientation
    t.photo_slots = body.photo_slots or t.photo_slots
    t.ai_prompt = body.ai_prompt
    t.ai_provider = body.ai_provider

    if body.bg_image_data:
        t.bg_image_path = _save_base64_image(body.bg_image_data, "bg")
    elif body.bg_image_path is not None:
        t.bg_image_path = body.bg_image_path

    if body.frame_image_data:
        t.frame_image_path = _save_base64_image(body.frame_image_data, "frame")
    elif body.frame_image_path is not None:
        t.frame_image_path = body.frame_image_path

    if body.thumbnail_data:
        t.thumbnail_path = _save_base64_image(body.thumbnail_data, "thumb")
    elif body.thumbnail_path is not None:
        t.thumbnail_path = body.thumbnail_path

    if body.elements is not None:
        db.query(TemplateElement).filter(TemplateElement.template_id == t.id).delete()
        for idx, el in enumerate(body.elements):
            db.add(TemplateElement(
                template_id=t.id,
                type=el.type,
                x=el.x,
                y=el.y,
                width=el.width,
                height=el.height,
                rotation=el.rotation,
                sort_order=el.sort_order or idx,
                props_json=el.props_json,
            ))
    db.commit()
    db.refresh(t)
    return _template_to_response(t)


@router.delete("/{tpl_id}")
def delete_template(tpl_id: int, db: Session = Depends(get_db)):
    t = db.query(Template).filter(Template.id == tpl_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template tidak ditemukan")
    for attr in ("bg_image_path", "frame_image_path", "thumbnail_path"):
        path = getattr(t, attr)
        if path:
            full = os.path.join(UPLOAD_DIR, path)
            if os.path.exists(full):
                os.remove(full)
    db.delete(t)
    db.commit()
    return {"detail": "Template dihapus"}
