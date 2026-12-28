"""
Mood anchors for music recommendation.
"""
from dataclasses import dataclass
import numpy as np

def _normalize_tempo(tempo: float) -> float:
    return tempo / 200.0
def _denormalize_tempo(tempo_norm: float) -> float:
    return tempo_norm * 200.0
def _mood_embedding(valence: float, energy: float, danceability: float, acousticness: float, tempo: float) -> np.ndarray:
    return np.array([valence, energy, danceability, acousticness, _normalize_tempo(tempo)], dtype=np.float32)

@dataclass
class Mood:
    name: str
    clip_prompts: list[str] 
    genres: list[str]      
    valence: float
    energy: float
    danceability: float
    acousticness: float
    tempo: float

    def embedding(self) -> np.ndarray:
        return _mood_embedding(self.valence, self.energy, self.danceability, self.acousticness, self.tempo)


# The five numbers are valence, energy, danceability, acousticness and tempo.
MOODS: list[Mood] = [
    Mood(
        "happy_upbeat",
        [
            "a cheerful sunny day full of joy and positive energy",
            "feeling great today, everything is going right",
            "laughing and smiling with friends in the sunshine",
            "a bright colourful photo of a fun day out",
        ],
        ["pop", "indie-pop", "dance", "disco", "soul", "rock"],
        0.90, 0.85, 0.80, 0.10, 128,
    ),
    Mood(
        "melancholic",
        [
            "a sad emotional moment, longing and heartbreak",
            "missing someone who is gone",
            "feeling lonely and crying",
            "a photo of a person sitting alone looking sad",
        ],
        ["singer-songwriter", "acoustic", "folk", "indie-pop", "pop", "emo"],
        0.15, 0.25, 0.30, 0.60, 70,
    ),
    Mood(
        "dreamy_nostalgic",
        [
            "a hazy nostalgic memory, soft and wistful",
            "looking back at old photos from childhood",
            "golden hour light and a slow quiet afternoon",
            "a faded film photo of a peaceful landscape",
        ],
        ["indie-pop", "folk", "chill", "psych-rock", "garage", "alt-rock"],
        0.55, 0.35, 0.40, 0.70, 80,
    ),
    Mood(
        "workout",
        [
            "intense athletic training, pumped up and powerful",
            "going for a run or lifting weights at the gym",
            "sweating through a hard training session",
            "a photo of someone exercising",
        ],
        ["edm", "hip-hop", "dance", "house", "hardcore", "rock"],
        0.70, 0.95, 0.80, 0.05, 150,
    ),
    Mood(
        "dark_moody",
        [
            "brooding dark atmosphere, tense and cinematic",
            "empty streets late at night in the city",
            "something feels off tonight, uneasy and mysterious",
            "a dark photo with deep shadows and neon light",
        ],
        ["alt-rock", "trip-hop", "electro", "garage", "goth", "hip-hop"],
        0.15, 0.65, 0.40, 0.20, 100,
    ),
    Mood(
        "party",
        [
            "a crowded dance floor, euphoric and celebratory",
            "dancing all night at the club with friends",
            "celebrating a birthday with drinks and loud music",
            "a photo of a crowd at a party",
        ],
        ["dance", "disco", "house", "hip-hop", "edm", "pop"],
        0.85, 0.90, 0.90, 0.05, 128,
    ),
    Mood(
        "chill_lofi",
        [
            "a relaxed evening, calm and mellow",
            "a lazy day at home doing nothing",
            "unwinding with a warm drink on a rainy day",
            "a photo of a cosy room with soft light",
        ],
        ["chill", "soul", "jazz", "indie-pop", "trip-hop"],
        0.50, 0.30, 0.55, 0.75, 85,
    ),
    Mood(
        "romantic",
        [
            "an intimate candlelit evening, tender and loving",
            "a lovely night out with the person I love",
            "falling in love, holding hands",
            "a photo of a couple together",
        ],
        ["soul", "pop", "jazz", "acoustic", "singer-songwriter", "country"],
        0.70, 0.40, 0.50, 0.55, 90,
    ),
    Mood(
        "focus_study",
        [
            "deep concentration and productivity, minimal and clean",
            "studying for an exam at the library",
            "getting work done on a deadline",
            "a photo of a desk with a laptop and notebooks",
        ],
        ["classical", "piano", "ambient", "new-age"],
        0.45, 0.40, 0.35, 0.50, 110,
    ),
    Mood(
        "angry_intense",
        [
            "raw aggression and frustration, loud and confrontational",
            "so mad right now, I want to scream",
            "furious after an argument",
            "a photo of someone shouting in anger",
        ],
        ["metal", "hard-rock", "punk", "metalcore", "industrial"],
        0.20, 0.95, 0.60, 0.05, 160,
    ),
]
