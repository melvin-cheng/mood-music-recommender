import io
import os
from contextlib import asynccontextmanager
from uuid import UUID
from fastapi import Depends, FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel
from .recommender import MusicMoodRecommender
from .mood_anchors import MOODS
from .database import create_tables, get_session, Entry
from .auth import get_user_id
from .storage import save_photo, load_photo, delete_photo
from sqlmodel import Session, select

SONGS_CSV_PATH = os.environ.get("SONGS_CSV_PATH", "data/tracks_cleaned.csv")

# Global recommender instance so that it can be reused across requests and not reloaded every time
@asynccontextmanager
async def lifespan(app: FastAPI):
    global recommender
    recommender = MusicMoodRecommender(SONGS_CSV_PATH)
    create_tables()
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

# Finds songs and moods, then saves the photo and entry
@app.post("/entries")
def create_entry(
    image_file: UploadFile | None = File(None),
    caption: str | None = Form(None),
    k: int = Form(default=10, ge=1, le=500),
    session: Session = Depends(get_session),
    user_id: UUID = Depends(get_user_id),
):
    result = get_songs_and_moods(image_file, caption, k)

    # Save the entry to the database
    entry = Entry(
        user_id=user_id,
        caption=caption,
        mood=result["moods"][0]["name"] if result["moods"] else None,
        songs=result["recommendations"],
    )

    # Upload the photo if there is one
    if image_file is not None:
        entry.image_path, entry.image_width, entry.image_height = save_photo(image_file.file)

    session.add(entry)
    session.commit()
    session.refresh(entry)

    return entry

# Finds one of this person's entries, or returns a 404
def find_entry(entry_id: int, session: Session, user_id: UUID) -> Entry:
    entry = session.get(Entry, entry_id)
    if entry is None or entry.user_id != user_id:
        raise HTTPException(status_code=404, detail="Entry not found.")
    return entry

# Returns this person's entries, newest first
@app.get("/entries")
def get_entries(session: Session = Depends(get_session), user_id: UUID = Depends(get_user_id)):
    return session.exec(select(Entry).where(Entry.user_id == user_id).order_by(Entry.created_at.desc())).all()

# Returns one entry
@app.get("/entries/{entry_id}")
def get_entry(entry_id: int, session: Session = Depends(get_session), user_id: UUID = Depends(get_user_id)):
    return find_entry(entry_id, session, user_id)

# What PATCH accepts: a song's id, or null to clear the choice
class ChooseSong(BaseModel):
    chosen_track_id: str | None

# Chooses a song for an entry
@app.patch("/entries/{entry_id}")
def update_entry(entry_id: int, body: ChooseSong, session: Session = Depends(get_session), user_id: UUID = Depends(get_user_id)):
    entry = find_entry(entry_id, session, user_id)
    entry.chosen_track_id = body.chosen_track_id
    session.commit()
    session.refresh(entry)
    return entry

# Deletes an entry and its photo
@app.delete("/entries/{entry_id}", status_code=204)
def delete_entry(entry_id: int, session: Session = Depends(get_session), user_id: UUID = Depends(get_user_id)):
    entry = find_entry(entry_id, session, user_id)
    path = entry.image_path
    session.delete(entry)
    session.commit()
    if path:
        delete_photo(path)

# Returns an entry's photo
@app.get("/entries/{entry_id}/photo")
def get_photo(entry_id: int, session: Session = Depends(get_session), user_id: UUID = Depends(get_user_id)):
    entry = find_entry(entry_id, session, user_id)
    if entry.image_path is None:
        raise HTTPException(status_code=404, detail="This entry has no photo.")
    return Response(load_photo(entry.image_path), media_type="image/jpeg")
