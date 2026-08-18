import os, uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from config import UPLOAD_DIR

router = APIRouter(prefix="/api/upload", tags=["Upload"])

ALLOWED_TYPES = {"image/png", "image/jpeg", "image/jpg", "image/webp"}


@router.post("/image")
async def upload_image(file: UploadFile = File(...), folder: str = "components"):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Format harus PNG, JPG, atau WebP")

    save_dir = os.path.join(UPLOAD_DIR, folder)
    os.makedirs(save_dir, exist_ok=True)

    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "png"
    filename = f"{folder}_{uuid.uuid4().hex[:12]}.{ext}"
    filepath = os.path.join(save_dir, filename)

    with open(filepath, "wb") as f:
        content = await file.read()
        f.write(content)

    return {"path": f"{folder}/{filename}", "filename": filename}
