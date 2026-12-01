from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.core.config import get_settings
from app.data.loader import load_pilot_dataset
from app.data.state_store import state_store
from app.engines.lenslock_engine import recommend_next_observations
from app.engines.network_engine import evaluate_network_and_communities
from app.engines.priority_engine import compute_community_priorities
from app.engines.uncertainty_engine import compute_mean_uncertainty, detect_blind_spots
from app.models.schemas import (
    ActivityEvent,
    AiBriefRequest,
    AiBriefResponse,
    AnalysisRequest,
    AnalysisResult,
    EventCreateRequest,
    GnssPositionStatus,
    HealthResponse,
    Observation,
    ObservationCreateRequest,
    ObservationVerifyRequest,
    PilotDatasetResponse,
    PositioningUpdateRequest,
    RoadSegment,
    RoadToggleRequest,
    UavCoverageZone,
    UavFootprintRequest,
)
from app.services.analysis_service import run_analysis
from app.services.gemini_service import analyze_observation_evidence, generate_situation_brief

router = APIRouter(prefix="/api", tags=["munai"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.munai_app_name,
        version="0.3.0",
        pilot_region=settings.munai_pilot_region,
        gnss_primary="NavIC (IRNSS) + Multi-GNSS",
        gemini_configured=bool(settings.gemini_api_key),
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/pilot/dataset", response_model=PilotDatasetResponse)
def get_pilot_dataset() -> PilotDatasetResponse:
    return load_pilot_dataset()


@router.post("/analysis/run", response_model=AnalysisResult)
def execute_analysis(request: AnalysisRequest) -> AnalysisResult:
    return run_analysis(request)


@router.post("/observations", response_model=Observation)
def submit_observation(request: ObservationCreateRequest) -> Observation:
    label, confidence = analyze_observation_evidence(request)
    return state_store.add_observation(request, detection_label=label, confidence=confidence)


@router.patch("/observations/{obs_id}/verify", response_model=Observation)
def verify_observation(obs_id: str, request: ObservationVerifyRequest) -> Observation:
    updated = state_store.verify_observation(obs_id, request)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Observation {obs_id} not found")
    return updated


@router.post("/uav/footprint", response_model=UavCoverageZone)
def update_uav_footprint(request: UavFootprintRequest) -> UavCoverageZone:
    return state_store.upsert_uav_footprint(request)


@router.post("/events", response_model=ActivityEvent)
def create_activity_event(request: EventCreateRequest) -> ActivityEvent:
    return state_store.record_event(request)


@router.post("/network/close-road", response_model=RoadSegment)
def close_road(request: RoadToggleRequest) -> RoadSegment:
    updated = state_store.close_road(request.road_id)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Road {request.road_id} not found")
    return updated


@router.post("/network/restore-road", response_model=RoadSegment)
def restore_road(request: RoadToggleRequest) -> RoadSegment:
    updated = state_store.restore_road(request.road_id)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Road {request.road_id} not found")
    return updated


@router.get("/positioning/status", response_model=GnssPositionStatus)
def get_positioning_status() -> GnssPositionStatus:
    return state_store.positioning


@router.post("/positioning/status", response_model=GnssPositionStatus)
def update_positioning_status(request: PositioningUpdateRequest) -> GnssPositionStatus:
    return state_store.update_positioning(request)


@router.post("/demo/reset", response_model=AnalysisResult)
def reset_demo_state() -> AnalysisResult:
    state_store.reset()
    return run_analysis(AnalysisRequest(max_recommendations=3, include_ai_brief=True))


@router.post("/ai/brief", response_model=AiBriefResponse)
def get_ai_brief(request: AiBriefRequest) -> AiBriefResponse:
    observations, hazards, roads, communities, _, uavs = state_store.snapshot(request.locality_filter)
    conn, _, eval_coms = evaluate_network_and_communities(roads, communities)
    bs = detect_blind_spots(observations, roads, eval_coms, uavs)
    unc = compute_mean_uncertainty(observations, roads)
    prios = compute_community_priorities(eval_coms, hazards, observations, roads)
    recs = recommend_next_observations(roads, eval_coms, observations, hazards, bs, uavs, limit=3)
    return generate_situation_brief(
        hazards=hazards,
        recommendations=recs,
        priorities=prios,
        communities=eval_coms,
        connectivity_index=conn,
        mean_uncertainty=unc,
        locale=request.locale,
    )
