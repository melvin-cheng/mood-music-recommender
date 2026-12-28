"""
1. Encode (image, caption) into a 512-d CLIP embedding.
2. Score it against each mood's text embedding using cosine similarity.
3. Softmax over scores -> mood distribution.
4. Share the k songs out between the strongest moods.
5. For each mood, find songs in its genres with the closest audio features,
   then pick among them at random, favouring popular ones.
"""
from __future__ import annotations
from dataclasses import dataclass
import numpy as np
import pandas as pd
import torch
import torch.nn.functional as F
from PIL import Image
from .embeddings import PostEncoder
from .mood_anchors import MOODS, Mood


FEATURE_COLS = ["valence", "energy", "danceability", "acousticness", "tempo_norm"]
TEMPO_NORM = 200.0

# Settings for choosing songs
MIN_POPULARITY = 40    # out of 100
MAX_MOODS = 3          # how many moods can share the list
MIN_MOOD_SCORE = 0.15  # a mood weaker than this gets no songs
CANDIDATES = 150       # how many close matches to pick from at random

NON_ENGLISH_GENRES = [
    "cantopop", "forro", "french", "funk", "german", "gospel", "indian", "k-pop", "pop-film", "sad",
    "salsa", "samba", "sertanejo", "spanish", "swedish", "tango", "party", "afrobeat",
]

# Accented or non-Latin letters, or common Spanish, Portuguese, German and Indonesian words
NON_ENGLISH_TITLE = (
    r"[^\x00-\x7F‘’“”–—…]|(?i:\b(?:de|del|el|los|las|que|por|una|mi|tu|te|sin|con|yo|amor|vida|"
    r"ao vivo|en vivo|meu|minha|voce|ich|und|der|das|nicht|yang|aku|kamu|cinta|dan)\b)"
)

def mood_to_target(mood: Mood) -> np.ndarray:
    return np.array([
        mood.valence,
        mood.energy,
        mood.danceability,
        mood.acousticness,
        mood.tempo / TEMPO_NORM,
    ], dtype=np.float32)


@dataclass
class Recommendation:
    track_id: str
    name: str
    artist_name: str
    album_name: str
    genre: str
    score: float 


def _load_dataset(path: str) -> pd.DataFrame:
    """Load the songs worth recommending: known, musical, and mostly in English."""
    raw_cols = ["valence", "energy", "danceability", "acousticness", "tempo"]
    text_cols = ["track_id", "track_name", "artists", "track_genre"]
    df = pd.read_csv(path, usecols=text_cols + raw_cols + ["popularity", "speechiness"])
    df = df.dropna(subset=raw_cols + text_cols)

    # The data has no language column, so an artist counts as non-English when
    # a quarter or more of their songs are in non-English genres.
    foreign_share = df["track_genre"].isin(NON_ENGLISH_GENRES).groupby(df["artists"]).mean()
    foreign_artists = foreign_share[foreign_share >= 0.25].index

    mood_genres = {genre for mood in MOODS for genre in mood.genres}
    df = df[
        (df["popularity"] >= MIN_POPULARITY)
        & (df["speechiness"] < 0.5)  # leaves out comedy and spoken word
        & (df["tempo"] > 0)
        & df["track_genre"].isin(mood_genres)
        & ~df["artists"].isin(foreign_artists)
        & ~df["track_name"].str.contains(NON_ENGLISH_TITLE)
    ].copy()
    df["tempo_norm"] = df["tempo"] / TEMPO_NORM
    return df.reset_index(drop=True)


def _share_out(scores: np.ndarray, k: int) -> list[tuple[int, int]]:
    """Split k songs between the strongest moods. Returns (mood index, number of songs) pairs."""
    top = np.argsort(-scores)[:MAX_MOODS]
    top = top[(scores[top] >= MIN_MOOD_SCORE) | (top == top[0])]
    shares = scores[top] / scores[top].sum() * k
    counts = np.floor(shares).astype(int)
    counts[np.argsort(counts - shares)[: k - counts.sum()]] += 1  # hand out what rounding left over
    return [(int(mood), int(count)) for mood, count in zip(top, counts) if count > 0]


class MusicMoodRecommender:

    def __init__(self, dataset_path: str, image_weight: float = 0.5, softmax_temp: float = 100.0,) -> None:
        self.image_weight = image_weight
        self.softmax_temp = softmax_temp
        self._encoder = PostEncoder()
        self._songs = _load_dataset(dataset_path)
        self._anchor_embs = self._precompute_anchors()
        self._random = np.random.default_rng()

        # Put every feature on the same scale, so no single one dominates the distance.
        features = self._songs[FEATURE_COLS].to_numpy(dtype=np.float32)
        targets = np.stack([mood_to_target(mood) for mood in MOODS])
        mean, std = features.mean(axis=0), features.std(axis=0)
        self._features = (features - mean) / std  # (n_songs, n_features)
        self._targets = (targets - mean) / std    # (n_moods, n_features)
        self._songs_by_mood = [
            np.flatnonzero(self._songs["track_genre"].isin(mood.genres)) for mood in MOODS
        ]

    def _precompute_anchors(self) -> torch.Tensor:
        """Average each mood's descriptions into one embedding."""
        averages = [self._encoder.encode_text(mood.clip_prompts).mean(dim=0) for mood in MOODS]
        return F.normalize(torch.stack(averages), dim=-1)

    def _mood_scores(self, embedding: torch.Tensor) -> np.ndarray:
        """
        Compute softmax-normalized cosine similarity scores between the input embedding and the mood anchors.
        embedding: (512,)
        returns: (n_moods,)
        """
        sims = F.cosine_similarity(embedding.unsqueeze(0), self._anchor_embs)
        scores = F.softmax(sims * self.softmax_temp, dim=0)
        return scores.cpu().numpy()

    def recommend(self, image: Image.Image | None = None, caption: str | None = None, k: int = 10,) -> tuple[list[Recommendation], np.ndarray]:
        """
        Recommend songs based on an image and/or caption.
        self.image_weight controls the relative importance of the image vs caption.
        image: PIL Image or None
        caption: string or None
        k: number of recommendations to return
    
        """
        embedding = self._encoder.encode(image, caption, self.image_weight)
        scores = self._mood_scores(embedding)

        recommendations = []
        used_artists = set()
        for mood, count in _share_out(scores, k):
            recommendations += self._pick_songs(mood, count, used_artists)
        return recommendations, scores

    def _pick_songs(self, mood: int, count: int, used_artists: set[str]) -> list[Recommendation]:
        """Pick songs for one mood, with at most one song per artist."""
        songs = self._songs_by_mood[mood]
        dists = np.linalg.norm(self._features[songs] - self._targets[mood], axis=1)
        closest = np.argsort(dists)[: max(CANDIDATES, count * 10)]

        # Shuffle the close matches, with popular songs more likely to come first.
        popularity = self._songs["popularity"].to_numpy()[songs[closest]].astype(float) ** 2
        order = self._random.choice(closest, size=len(closest), replace=False, p=popularity / popularity.sum())

        picks = []
        for i in order:
            song = self._songs.iloc[songs[i]]
            if song["artists"] in used_artists:
                continue
            used_artists.add(song["artists"])
            picks.append(
                Recommendation(
                    track_id=song["track_id"],
                    name=song["track_name"],
                    artist_name=song["artists"],
                    album_name="",  # not in the dataset
                    genre=song["track_genre"],
                    score=float(dists[i]),
                )
            )
            if len(picks) == count:
                break
        return picks


MoodMusicRecommender = MusicMoodRecommender
