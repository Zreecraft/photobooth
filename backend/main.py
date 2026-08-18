from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from database import engine
import models
from routers import categories, templates, upload, ai

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Photobrut API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads directory exists
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(categories.router)
app.include_router(templates.router)
app.include_router(upload.router)
app.include_router(ai.router)