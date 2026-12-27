import io
import os
from uuid import uuid4

from dotenv import load_dotenv
from PIL import Image, ImageOps
from supabase import create_client

load_dotenv()

BUCKET = "Photos"  # must match the name in Supabase exactly, including capitals
supabase = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])


# Shrinks and uploads a photo, returns its path and size
def save_photo(file) -> tuple[str, int, int]:
    file.seek(0)  # go back to the start, it was already read once
    image = ImageOps.exif_transpose(Image.open(file)).convert("RGB")
    image.thumbnail((2000, 2000))

    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=85)

    path = f"{uuid4()}.jpg"
    supabase.storage.from_(BUCKET).upload(
        path, buffer.getvalue(), {"content-type": "image/jpeg"}
    )
    return path, image.width, image.height


def load_photo(path: str) -> bytes:
    return supabase.storage.from_(BUCKET).download(path)


def delete_photo(path: str):
    supabase.storage.from_(BUCKET).remove([path])
