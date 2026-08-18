import os
from dotenv import load_dotenv

# Always resolve relative to THIS file's actual location
_backend_dir = os.path.dirname(os.path.abspath(__file__))
_project_root = os.path.dirname(_backend_dir)
load_dotenv(os.path.join(_project_root, '.env'))
# Also try loading from project root directly
load_dotenv(os.path.join(_project_root, '.env'), override=False)

UPLOAD_DIR = os.path.join(_backend_dir, "uploads")
DB_PATH = os.path.join(_backend_dir, "photobrut.db")

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{DB_PATH}"
)

SECRET_KEY = os.getenv("SECRET_KEY", "photobrut-super-secret-key-change-in-production-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

CORS_ORIGINS = ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"]

HF_API_KEY = os.getenv("VITE_HF_API_KEY", "")
GEMINI_KEY = os.getenv("VITE_GEMINI_KEY", "")
CF_API_TOKEN = os.getenv("VITE_CF_API_TOKEN", "")
CF_ACCOUNT_ID = os.getenv("VITE_CF_ACCOUNT_ID", "")
