import io
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel
from .recommender import MusicMoodRecommender
from .mood_anchors import MOODS
from database import create_tables, get_session, Entry

SONGS_CSV_PATH = os.environ.get("SONGS_CSV_PATH", "data/tracks_cleaned.csv")

# Global recommender instance so that it can be reused across requests and not reloaded every time
@asynccontextmanager
async def lifespan(app: FastAPI):
    global recommender
    recommender = MusicMoodRecommender(SONGS_CSV_PATH)
    yield

# FastAPI app 
app = FastAPI(lifespan=lifespan, title="Mood Music Recommender", description="A music recommendation system based on mood anchors.", version="1.0.0")

# Health check endpoint
@app.get("/health")
def health():
    return {"Status": "ok"}

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared by /recommend and /entries: checks the input, then finds the songs and moods
def get_songs_and_moods(image_file: UploadFile | None, caption: str | None, k: int) -> dict:
    # At least one of photo or caption is needed
    if image_file is None and (not caption or not caption.strip()):
        raise HTTPException(status_code=422, detail="Add a photo or a caption.")

    # Read the photo if there is one
    image = None
    if image_file is not None:
        try:
            image_bytes = image_file.file.read()
            image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")

    recommendations, scores = recommender.recommend(image, caption, k=k)

    # Pair each mood with its score, strongest mood first
    moods = [{"name": mood.name, "score": float(score)} for mood, score in zip(MOODS, scores)]
    moods.sort(key=lambda m: m["score"], reverse=True)

    return {
        "recommendations": [r.__dict__ for r in recommendations],
        "moods": moods,
    }

# Returns songs and moods, saves nothing
@app.post("/recommend")
def recommend(
    image_file: UploadFile | None = File(None),
    caption: str | None = Form(None),
    k: int = Form(default=10, ge=1, le=500)
):
    return get_songs_and_moods(image_file, caption, k)

# Will also save the photo and entry once the database exists
@app.post("/entries")
def create_entry(
    image_file: UploadFile | None = File(None),
    caption: str | None = Form(None),
    k: int = Form(default=10, ge=1, le=500)
):
    return get_songs_and_moods(image_file, caption, k)

# Gets entries, returns the entries
@app.get("/entries")
def get_entries():
    return {"entries": []}

# Gets an entry by ID, returns the entry
@app.get("/entries/{entry_id}")
def get_entry(entry_id: str):
    return {"entry": {"id": entry_id, "image": None, "caption": None}}

# Updates an entry by ID, returns the updated entry
@app.patch("/entries/{entry_id}")
def update_entry(entry_id: str, caption: str | None = Form(None)):
    return {"entry": {"id": entry_id, "image": None, "caption": caption}}

# Deletes an entry by ID, returns a message
@app.delete("/entries/{entry_id}")
def delete_entry(entry_id: str):
    return {"message": f"Entry {entry_id} deleted."}
