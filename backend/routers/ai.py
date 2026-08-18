import base64
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from schemas import AIGenerateRequest, AIGenerateResponse
from services.ai_service import build_structured_prompt, generate_frame_image
from services.layout_service import auto_layout

router = APIRouter(prefix="/api/ai", tags=["AI"])


class CloudflareRequest(BaseModel):
    prompt: str
    width: int = 1024
    height: int = 1024


@router.post("/cloudflare")
async def proxy_cloudflare(body: CloudflareRequest):
    cf_token = os.getenv("VITE_CF_API_TOKEN", "")
    cf_account_id = os.getenv("VITE_CF_ACCOUNT_ID", "")

    if not cf_token or not cf_account_id:
        raise HTTPException(status_code=400, detail="VITE_CF_API_TOKEN atau VITE_CF_ACCOUNT_ID belum di-set di .env")

    url = f"https://api.cloudflare.com/client/v4/accounts/{cf_account_id}/ai/run/@cf/black-forest-labs/flux-1-schnell"
    prompt = body.prompt[:2048]
    payload = {"prompt": prompt}

    try:
        async with __import__("httpx").AsyncClient(timeout=120) as client:
            resp = await client.post(
                url,
                json=payload,
                headers={
                    "Authorization": f"Bearer {cf_token}",
                    "Content-Type": "application/json",
                },
            )

            if resp.status_code != 200:
                try:
                    err_body = resp.json()
                    detail = err_body.get("errors", [{}])[0].get("message", resp.text[:300])
                except Exception:
                    detail = resp.text[:300]
                
                # Meneruskan status code asli (misal: 429 / 503) agar Frontend tahu server sibuk
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=f"Cloudflare API Error ({resp.status_code}): {detail}"
                )

            data = resp.json()
            result = data.get("result", {})
            img_b64 = result.get("image", "")

            if not img_b64:
                raise HTTPException(status_code=502, detail="Cloudflare tidak mengembalikan gambar")

            return {"image_url": f"data:image/png;base64,{img_b64}"}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cloudflare gagal: {str(e)}")


class GeminiRequest(BaseModel):
    prompt: str
    negative_prompt: str = ""
    width: int = 1024
    height: int = 1024


@router.post("/gemini")
async def proxy_gemini(body: GeminiRequest):
    gemini_key = os.getenv("VITE_GEMINI_KEY", "")
    if not gemini_key:
        raise HTTPException(status_code=400, detail="VITE_GEMINI_KEY belum di-set di .env")

    full_prompt = body.prompt
    if body.negative_prompt:
        full_prompt += f". Avoid: {body.negative_prompt}"

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key={gemini_key}"
    payload = {
        "contents": [{"parts": [{"text": f"Generate an image: {full_prompt}"}]}],
        "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]},
    }

    try:
        async with __import__("httpx").AsyncClient(timeout=120) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                try:
                    err_body = resp.json()
                    detail = err_body.get("error", {}).get("message", resp.text[:300])
                except Exception:
                    detail = resp.text[:300]
                
                # Meneruskan status code asli dari Gemini
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=f"Gemini API Error ({resp.status_code}): {detail}"
                )

            data = resp.json()
            candidates = data.get("candidates", [])
            if not candidates:
                raise HTTPException(status_code=502, detail="Gemini tidak mengembalikan hasil")

            parts = candidates[0].get("content", {}).get("parts", [])
            for part in parts:
                if "inlineData" in part:
                    img_data = part["inlineData"]
                    b64 = img_data.get("data", "")
                    mime = img_data.get("mimeType", "image/png")
                    return {"image_url": f"data:{mime};base64,{b64}"}

            raise HTTPException(status_code=502, detail="Gemini tidak menghasilkan gambar")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini gagal: {str(e)}")


@router.post("/generate", response_model=AIGenerateResponse)
async def generate_ai_frame(body: AIGenerateRequest):
    if not body.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt tidak boleh kosong")

    final_prompt = build_structured_prompt(
        user_prompt=body.prompt,
        style=body.style,
        theme=body.theme,
        colors=body.colors,
        mood=body.mood,
        decorations=body.decorations,
        photo_slots=body.photo_slots,
        orientation=body.orientation,
        width=body.width,
        height=body.height,
    )

    gemini_key = os.getenv("VITE_GEMINI_KEY", "")
    try:
        image_data_url = await generate_frame_image(
            prompt=final_prompt,
            width=body.width,
            height=body.height,
            orientation=body.orientation,
            hf_api_key=gemini_key,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gagal generate AI: {str(e)}")

    elements = auto_layout(
        canvas_width=body.width,
        canvas_height=body.height,
        num_slots=body.photo_slots,
        orientation=body.orientation,
    )

    return AIGenerateResponse(
        image_url=image_data_url,
        elements=elements,
        prompt_used=final_prompt,
    )