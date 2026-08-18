import os, shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from database import get_db
from models import Category
from schemas import CategoryCreate, CategoryResponse
from config import UPLOAD_DIR

router = APIRouter(prefix="/api/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).order_by(Category.sort_order, Category.id).all()
    return [CategoryResponse.model_validate(c) for c in cats]


@router.post("", response_model=CategoryResponse)
def create_category(body: CategoryCreate, db: Session = Depends(get_db)):
    cat = Category(name=body.name, sort_order=body.sort_order or 0)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat)


@router.put("/{cat_id}", response_model=CategoryResponse)
def update_category(cat_id: int, body: CategoryCreate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category tidak ditemukan")
    cat.name = body.name
    if body.sort_order is not None:
        cat.sort_order = body.sort_order
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat)


@router.delete("/{cat_id}")
def delete_category(cat_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category tidak ditemukan")
    if cat.banner_path:
        full_path = os.path.join(UPLOAD_DIR, cat.banner_path)
        if os.path.exists(full_path):
            os.remove(full_path)
    db.delete(cat)
    db.commit()
    return {"detail": "Category dihapus"}


@router.post("/{cat_id}/banner", response_model=CategoryResponse)
def upload_banner(cat_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category tidak ditemukan")
    if file.content_type not in ("image/png", "image/jpeg", "image/jpg"):
        raise HTTPException(status_code=400, detail="Format harus PNG atau JPG")

    banner_dir = os.path.join(UPLOAD_DIR, "banners")
    os.makedirs(banner_dir, exist_ok=True)
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "png"
    filename = f"banner_{cat.id}.{ext}"
    filepath = os.path.join(banner_dir, filename)

    if cat.banner_path:
        old = os.path.join(UPLOAD_DIR, cat.banner_path)
        if os.path.exists(old):
            os.remove(old)

    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    cat.banner_path = f"banners/{filename}"
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat)
