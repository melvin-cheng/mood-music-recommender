import os
from datetime import datetime, timezone

from dotenv import load_dotenv
from sqlalchemy import JSON, Column, DateTime
from sqlmodel import Field, Session, SQLModel, create_engine
from uuid import UUID

load_dotenv()  # reads .env

# The connection, made once
engine = create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)


# One row = one journal entry
class Entry(SQLModel, table=True):
    __tablename__ = "entries"

    id: int | None = Field(default=None, primary_key=True)
    user_id: UUID | None = None 
    caption: str | None = None
    image_path: str | None = None
    image_width: int | None = None
    image_height: int | None = None
    mood: str
    songs: list[dict] = Field(sa_column=Column(JSON, nullable=False))
    chosen_track_id: str | None = None
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )


# Creates the table if it doesn't exist
def create_tables():
    SQLModel.metadata.create_all(engine)


# Gives each request its own session
def get_session():
    with Session(engine) as session:
        yield session