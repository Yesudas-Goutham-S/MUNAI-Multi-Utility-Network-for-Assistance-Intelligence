import json
from functools import lru_cache
from pathlib import Path

from app.models.schemas import (
    Community,
    Hazard,
    LocalityName,
    Observation,
    PilotDatasetResponse,
    RoadSegment,
)

DATASET_PATH = Path(__file__).resolve().parent / "pilot_dataset.json"


@lru_cache
def load_pilot_dataset() -> PilotDatasetResponse:
    """Load and validate the local demonstration dataset against strict Pydantic contracts."""
    raw = json.loads(DATASET_PATH.read_text(encoding="utf-8"))
    return PilotDatasetResponse.model_validate(raw)


def filter_dataset_by_locality(
    dataset: PilotDatasetResponse, locality: LocalityName | None
) -> tuple[list[Observation], list[Hazard], list[RoadSegment], list[Community]]:
    if locality is None:
        return (
            dataset.observations,
            dataset.hazards,
            dataset.road_segments,
            dataset.communities,
        )
    return (
        [o for o in dataset.observations if o.locality == locality],
        [h for h in dataset.hazards if h.locality == locality],
        [r for r in dataset.road_segments if r.locality == locality],
        [c for c in dataset.communities if c.locality == locality],
    )
