import httpx
import random
import base64
import os
from urllib.parse import quote

THEME_KEYWORDS = {
    "spiderman": "Spiderman superhero theme with red and blue color scheme, web pattern decorations, comic book style action elements, city skyline backdrop, dynamic web-slinging poses",
    "thor": "Thor Norse mythology theme with golden lightning bolts, Asgardian rune symbols, dramatic storm clouds, Mjolnir hammer motifs, electric energy effects",
    "avengers": "Avengers superhero team theme with bold shield emblem, dynamic action composition, metallic and red color scheme, team logo elements, heroic atmosphere",
    "reality-club": "Reality Club indie music theme with concert stage lights, vinyl records, guitar silhouettes, vintage amplifier motifs, grunge aesthetic",
    "tame-impala": "Tame Impala psychedelic theme with swirling rainbow gradients, kaleidoscope patterns, dreamy cloud layers, retro synthwave colors, cosmic space elements",
    "birthday": "Birthday celebration theme with colorful balloons, confetti streamers, decorated birthday cake, party hats, golden stars, festive ribbon banners",
    "wedding": "Elegant wedding theme with white roses and peonies flower arrangements, soft pastel pink and gold color scheme, lace texture borders, couple silhouette, romantic calligraphy",
    "graduation": "Graduation celebration theme with academic mortarboard caps, diploma scroll, golden tassel details, university building silhouette, celebratory confetti",
    "christmas": "Christmas holiday theme with decorated pine tree, snowflakes, red and green ornaments, golden bells, candy cane stripes, warm fireplace glow",
    "halloween": "Halloween spooky theme with carved pumpkins, haunted house silhouette, bats and cobwebs, purple and orange color scheme, ghostly fog, full moon backdrop",
}

STYLE_KEYWORDS = {
    "cinematic": "cinematic movie poster style with dramatic rim lighting, shallow depth of field bokeh background, film color grading, lens flare accents, Hollywood blockbuster quality",
    "retro": "retro 1970s vintage aesthetic with warm sepia tones, faded film grain texture, distressed paper edges, classic typography, Kodak film color palette",
    "neon": "neon sign glow effect with vibrant fluorescent tube lights on dark matte background, light bloom reflections, cyberpunk color palette, electric blue and hot pink accents",
    "dark-mode": "premium dark mode design with deep matte black background, subtle silver and gold metallic accents, glassmorphism effects, elegant minimalist layout",
    "comic-book": "Marvel comic book pop art style with bold black ink outlines, Ben-Day halftone dot patterns, dynamic action lines, primary color scheme, vintage comic panel layout",
    "minimalist": "ultra-clean minimalist modern design with plenty of white space, thin geometric lines, sans-serif typography, muted pastel accent colors, Swiss design influence",
    "fantasy": "high fantasy magical theme with ethereal glowing particles, enchanted forest elements, mystical aurora borealis sky, crystal and gemstone accents, fairy dust trails",
    "watercolor": "handmade watercolor painting style with soft wet-on-wet color bleeding, paper texture visible, loose brush strokes, organic paint splatters, artistic imperfections",
    "3d-render": "photorealistic 3D rendered design with realistic material textures, studio lighting setup, ambient occlusion shadows, depth and dimension, Unreal Engine quality",
    "pixel-art": "retro pixel art game style with 16-bit color palette, visible pixel grid, nostalgic arcade game aesthetic, sprite-based graphics, CRT screen effect",
}

MOOD_KEYWORDS = {
    "epic": "epic grand dramatic atmosphere with golden hour lighting, sweeping cinematic vista, powerful and majestic mood",
    "mysterious": "mysterious dark enchanting atmosphere with deep shadows, fog effects, moonlit ambiance, secrets hidden in darkness",
    "energetic": "high-energy dynamic atmosphere with explosive movement, vibrant saturated colors, action-packed composition, adrenaline rush feeling",
    "dreamy": "soft dreamy ethereal atmosphere with lens blur, pastel color wash, gentle light rays, floating elements, surreal peaceful mood",
    "dark": "dark moody atmospheric with dramatic chiaroscuro lighting, deep blacks, minimal highlights, noir film aesthetic",
    "nostalgic": "warm nostalgic sentimental atmosphere with golden warm tones, soft vignette, vintage photo filter, memory lane feeling",
    "elegant": "luxurious elegant sophisticated atmosphere with gold leaf accents, marble texture, velvet richness, high-end fashion editorial quality",
    "playful": "fun playful cheerful atmosphere with bright candy colors, bouncing elements, cartoon-style accents, joyful celebration mood",
}

DECORATION_KEYWORDS = {
    "web-effects": "intricate spider web patterns with morning dew drops on silk threads, organic flowing web designs",
    "lightning": "dramatic lightning bolt strikes with electric blue and white energy crackling across the sky",
    "galaxy": "deep space galaxy nebula with swirling cosmic dust, thousands of stars, purple and blue gas clouds",
    "vinyl-records": "classic vinyl LP records with rotating grooves, retro turntable elements, music note symbols",
    "neon-signs": "glowing neon tube signs with light bloom effect, buzzing fluorescent letters, vintage diner aesthetic",
    "film-grain": "vintage 35mm film grain texture with light leaks, dust particles, subtle scratches, analog photography feel",
    "clouds": "fluffy cumulus clouds with golden sunlight edges, soft wispy cirrus clouds, dreamy sky backdrop",
    "fairy-lights": "twinkling warm fairy lights string with soft bokeh glow, magical string light curtain, warm ambiance",
    "leaves": "falling autumn leaves in red orange and gold, gentle wind-blown botanical elements, nature frame",
    "hearts": "floating red and pink hearts with glossy 3D effect, love letter envelopes, romantic rose petals",
    "photo-props": "fun photo booth props with mustache on stick, oversized sunglasses, bow ties, paper crowns",
    "confetti": "colorful confetti pieces raining down with metallic gold and silver strips, celebration confetti explosion",
    "sparkles": "brilliant sparkling glitter particles with star-burst lens flares, diamond-like shine effects",
    "geometric": "modern geometric shapes with clean triangles circles and hexagons, gold wireframe accents",
    "floral": "beautiful floral arrangement with roses peonies and wildflowers, botanical illustration style",
}


def build_structured_prompt(
    user_prompt: str,
    style: str = None,
    theme: str = None,
    colors: list = None,
    mood: str = None,
    decorations: list = None,
    photo_slots: int = 4,
    orientation: str = "portrait",
    width: int = 1200,
    height: int = 1800,
    layout_type: str = "grid",
    photo_size_ratio: str = "large"
) -> str:

    parts = []

    # 1. Format Utama Commercial Photobooth
    parts.append(
        "Commercial graphic design template for a photobooth frame. "
        "A clean decorative border layout with empty central photo placeholders."
    )

    # 2. Detail Tema
    if theme and theme in THEME_KEYWORDS:
        parts.append(f"Theme: {THEME_KEYWORDS[theme]}.")
    elif theme:
        parts.append(f"Theme: {theme} theme with matching decorative accents.")

    # 3. Prompt Tambahan User
    if user_prompt.strip():
        parts.append(f"Additional details: {user_prompt.strip()}.")

    # 4. Gaya Visual
    if style and style in STYLE_KEYWORDS:
        parts.append(f"Visual style: {STYLE_KEYWORDS[style]}.")
    elif style:
        parts.append(f"Visual style: {style} style.")

    # 5. Skema Warna
    if colors:
        color_descs = [f"hex color {c}" if c.startswith("#") else c for c in colors]
        parts.append(f"Color palette: {', '.join(color_descs)}.")

    # 6. Suasana (Mood)
    if mood and mood in MOOD_KEYWORDS:
        parts.append(f"Atmosphere: {MOOD_KEYWORDS[mood]}.")

    # 7. Dekorasi Tambahan
    if decorations:
        deco_list = [DECORATION_KEYWORDS.get(d, d) for d in decorations]
        parts.append(f"Decorations on outer border: {', '.join(deco_list)}.")

    # 8. Kontrol Proporsi (Diubah agar AI tidak membuat 1 kotak raksasa)
    if photo_size_ratio == "large":
        parts.append(
            "DESIGN PROPORTIONS: Thin outer decorative borders. "
            "All photo slots must be of equal size and evenly distributed."
        )
    else:
        parts.append("DESIGN PROPORTIONS: Balanced decorative frame borders with spacious photo area.")

    # 9. Aspect Ratio & Canvas Fill
    aspect_val = height / width if width > 0 else 1.5
    if aspect_val > 2.0:
        ratio_desc = "1:3 narrow photostrip aspect ratio"
    else:
        ratio_desc = "2:3 vertical portrait aspect ratio"

    parts.append(
        f"CANVAS ASPECT RATIO: {width}x{height} pixels, {ratio_desc}. "
        f"Fill the ENTIRE vertical canvas from top to bottom edge without blank top/bottom bars."
    )

    # 10. KONTROL TATA LETAK SLOT (DIBAAT SANGAT TEGAS & TANPA KATA "OR/ATAU")
    if layout_type == "strip":
        parts.append(
            f"LAYOUT STRUCTURE: Single vertical column with exactly {photo_slots} equal-sized solid white rectangular photo slots stacked from top to bottom."
        )
    else:
        if photo_slots == 2:
            grid_desc = "2 equal-sized rectangular photo slots stacked vertically in a single column."
        elif photo_slots == 3:
            # DIBIKIN TEGAS: 3 Slot tumpuk vertikal berukuran SAMA dari atas ke bawah
            grid_desc = "exactly 3 equal-sized rectangular photo slots stacked evenly in a single vertical column from top to bottom."
        elif photo_slots == 6:
            grid_desc = "exactly 6 equal-sized rectangular photo slots arranged in a symmetrical 2x3 grid (2 columns, 3 rows)."
        else: # 4 Slot
            grid_desc = "exactly 4 equal-sized rectangular photo slots arranged in a symmetrical 2x2 grid (2 columns, 2 rows)."

        parts.append(
            f"LAYOUT STRUCTURE: Clean symmetrical layout. "
            f"Arranged in {grid_desc}"
        )

    # 11. ATURAN KETAT SLOT (MENCEGAH MIRING & TULISAN ACAK)
    parts.append(
        "STRICT PHOTO SLOT RULES: "
        "1. Each photo slot MUST be a straight, flat, perfectly upright 90-degree solid white rectangle with clean sharp borders. "
        "2. NO tilted rectangles, NO slanted boxes, NO torn paper edges, NO polaroid tape. "
        "3. DO NOT write any text, fake letters, digits, or labels (NO gibberish text like 'Hallgrieen' or 'Pihotn') inside or outside the frame. "
        "4. Keep the inside of every white photo slot completely empty and solid white. "
        "5. Decorations must stay strictly outside the photo slots on the frame borders."
    )

    # 12. Quality Boosters & Negative Prompt Tegas
    parts.append(
        "4K ultra high resolution, clean graphic design, crisp print quality. "
        "CRITICAL NEGATIVE PROMPT: No text, no words, no letters, no handwriting, no fake logos, "
        "no slanted boxes, no tilted frames, no torn paper edges, no distorted slots, no blurry areas, "
        "no human faces inside photo slots, no top or bottom empty dark bars."
    )

    return " ".join(parts)


async def generate_frame_image(
    prompt: str,
    width: int = 1200,
    height: int = 1800,
    orientation: str = "portrait",
    hf_api_key: str = "",
) -> str:
    """Generate via Hugging Face (FLUX dev / schnell lewat fal-ai router)."""
    hf_key = hf_api_key or os.getenv("VITE_HF_API_KEY", "")

    if not hf_key:
        raise Exception("VITE_HF_API_KEY belum di-set di .env")

    aspect_val = height / width if width > 0 else 1.5

    if aspect_val >= 2.2:
        aspect_ratio_str = "1:3"
        gen_width, gen_height = 384, 1152
    elif aspect_val >= 1.2:
        aspect_ratio_str = "2:3"
        gen_width, gen_height = 672, 1008
    else:
        aspect_ratio_str = "1:1"
        gen_width, gen_height = 1024, 1024

    hf_url = "https://router.huggingface.co/fal-ai/fal-ai/flux/dev"

    payload = {
        "prompt": prompt,
        "aspect_ratio": aspect_ratio_str,
        "image_size": {
            "width": gen_width,
            "height": gen_height,
        },
        "num_images": 1,
    }

    async with httpx.AsyncClient(timeout=180.0) as client:
        resp = await client.post(
            hf_url,
            json=payload,
            headers={"Authorization": f"Bearer {hf_key}"},
        )

        if resp.status_code != 200:
            try:
                err_body = resp.json()
                detail = err_body.get("detail", err_body.get("error", resp.text[:200]))
            except Exception:
                detail = resp.text[:200]
            raise Exception(f"Hugging Face API Error ({resp.status_code}): {detail}")

        data = resp.json()
        images = data.get("images", [])
        if not images or not images[0].get("url"):
            raise Exception("Hugging Face tidak mengembalikan gambar")

        return images[0]["url"]


async def generate_frame_image_cloudflare(
    prompt: str,
    width: int = 1200,
    height: int = 1800,
    cf_account_id: str = "",
    cf_api_token: str = "",
) -> str:
    account_id = cf_account_id or os.getenv("CF_ACCOUNT_ID", "")
    api_token = cf_api_token or os.getenv("CF_API_TOKEN", "")

    if not account_id or not api_token:
        raise Exception("CF_ACCOUNT_ID atau CF_API_TOKEN belum di-set di .env")

    safe_width = min(width, 1024)
    safe_height = min(height, 1024)

    cf_url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/@cf/black-forest-labs/flux-1-schnell"

    payload = {
        "prompt": prompt[:2000],
        "width": safe_width,
        "height": safe_height,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            cf_url,
            json=payload,
            headers={"Authorization": f"Bearer {api_token}"},
        )

        if resp.status_code != 200:
            raise Exception(f"Cloudflare API Error ({resp.status_code}): {resp.text[:200]}")

        image_bytes = resp.content
        base64_str = base64.b64encode(image_bytes).decode("utf-8")
        return f"data:image/png;base64,{base64_str}"