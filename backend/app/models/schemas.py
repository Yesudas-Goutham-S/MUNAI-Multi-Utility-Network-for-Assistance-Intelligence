from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


LocalityName = Literal["Velachery", "Pallikaranai", "Madipakkam"]
GnssConstellation = Literal["NavIC", "NavIC+GPS", "Multi-GNSS", "INS-DeadReckoning"]
SeverityLevel = Literal["low", "moderate", "high", "critical"]


class StrictModel(BaseModel):
    """Base schema enforcing strict JSON request/response contracts."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class GeoPoint(StrictModel):
    lat: float = Field(..., ge=-90.0, le=90.0)
    lng: float = Field(..., ge=-180.0, le=180.0)


class EvidenceProvenance(StrictModel):
    source_id: str = Field(..., min_length=1)
    source_type: Literal[
        "uav_optical",
        "uav_thermal",
        "ground_unit",
        "citizen_report",
        "gauge_telemetry",
        "sar_satellite",
    ]
    captured_at: datetime
    gnss_constellation: GnssConstellation
    navic_lock: bool
    hdop: float = Field(..., ge=0.0, le=50.0)
    sensor_angle_deg: float = Field(..., ge=0.0, le=90.0)
    occlusion_factor: float = Field(..., ge=0.0, le=1.0)
    notes: str = ""


class GeographicUncertainty(StrictModel):
    cep_meters: float = Field(..., ge=0.0)
    dead_angle_index: float = Field(..., ge=0.0, le=1.0)
    confidence: float = Field(..., ge=0.0, le=1.0)
    uncertainty_polygon: list[GeoPoint] = Field(default_factory=list)
    ambiguity_reason: str = Field(..., min_length=1)


class Observation(StrictModel):
    id: str = Field(..., min_length=1)
    locality: LocalityName
    title: str = Field(..., min_length=1)
    title_ta: str = Field(..., min_length=1)
    observation_type: Literal[
        "surface_flooding",
        "drain_overflow",
        "road_obstruction",
        "substation_risk",
        "structural_damage",
        "clear_corridor",
    ] = "surface_flooding"
    location: GeoPoint
    water_depth_cm: float = Field(..., ge=0.0)
    passability_estimate: Literal["passable", "caution", "impassable", "unknown"]
    detection_label: str = "Surface water accumulation"
    severity: SeverityLevel = "moderate"
    submission_timestamp: datetime | None = None
    verification_status: Literal["simulated", "unverified", "verified"] = "simulated"
    human_review_status: Literal["pending", "approved", "flagged"] = "pending"
    image_filename: str | None = None
    uav_mission_id: str | None = None
    is_simulated: bool = True
    uncertainty: GeographicUncertainty
    provenance: EvidenceProvenance


class Hazard(StrictModel):
    id: str = Field(..., min_length=1)
    locality: LocalityName
    hazard_type: Literal[
        "flash_flood",
        "substation_inundation",
        "road_collapse",
        "drain_overflow",
        "marsh_breach",
    ]
    severity: SeverityLevel
    title: str = Field(..., min_length=1)
    title_ta: str = Field(..., min_length=1)
    location: GeoPoint
    radius_meters: float = Field(..., gt=0.0)
    confirmed: bool
    is_simulated: bool = True
    uncertainty: GeographicUncertainty
    affected_road_ids: list[str] = Field(default_factory=list)


class RoadSegment(StrictModel):
    id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    name_ta: str = Field(..., min_length=1)
    locality: LocalityName
    from_node: str = Field(..., min_length=1)
    to_node: str = Field(..., min_length=1)
    coordinates: list[GeoPoint] = Field(..., min_length=2)
    length_m: float = Field(..., gt=0.0)
    status: Literal["open", "restricted", "blocked", "uncertain"]
    flood_risk: float = Field(..., ge=0.0, le=1.0)
    uncertainty_score: float = Field(..., ge=0.0, le=1.0)
    is_critical_corridor: bool = False
    evidence_ref: str = "SIM-ROAD-FIXTURE"
    simulated_closed: bool = False
    is_simulated: bool = True


class Community(StrictModel):
    id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    name_ta: str = Field(..., min_length=1)
    locality: LocalityName
    category: Literal["shelter", "clinic", "residential_ward", "pump_station", "staging_hub"]
    location: GeoPoint
    population_at_risk: int = Field(..., ge=0)
    vulnerability_index: float = Field(..., ge=0.0, le=1.0)
    nearest_node: str = Field(..., min_length=1)
    isolation_risk: float = Field(..., ge=0.0, le=1.0)
    access_status: Literal["reachable", "degraded", "cut_off", "uncertain"]
    nearest_hospital_or_shelter: str | None = None
    distance_to_hub_m: float | None = None
    shortest_path_nodes: list[str] = Field(default_factory=list)
    primary_route_coords: list[GeoPoint] = Field(default_factory=list)
    alternative_route_coords: list[GeoPoint] = Field(default_factory=list)


class BlindSpot(StrictModel):
    id: str = Field(..., min_length=1)
    locality: LocalityName
    category: Literal[
        "no_recent_obs",
        "stale_obs",
        "conflicting_reports",
        "high_sev_low_conf",
        "incomplete_community_access",
        "insufficient_uav_coverage",
    ]
    title: str = Field(..., min_length=1)
    title_ta: str = Field(..., min_length=1)
    location: GeoPoint
    radius_meters: float = Field(..., gt=0.0)
    reason: str = Field(..., min_length=1)
    reason_ta: str = Field(..., min_length=1)
    evidence_age_hours: float = Field(..., ge=0.0)
    potential_severity: SeverityLevel
    confidence: float = Field(..., ge=0.0, le=1.0)
    recommended_action: str = Field(..., min_length=1)
    recommended_action_ta: str = Field(..., min_length=1)
    related_road_id: str | None = None
    resolved: bool = False
    is_simulated: bool = True


class PriorityScoreComponents(StrictModel):
    hazard_severity: float = Field(..., ge=0.0, le=1.0)
    community_impact: float = Field(..., ge=0.0, le=1.0)
    accessibility_loss: float = Field(..., ge=0.0, le=1.0)
    evidence_uncertainty: float = Field(..., ge=0.0, le=1.0)
    evidence_age: float = Field(..., ge=0.0, le=1.0)


class PriorityWeights(StrictModel):
    hazard_severity: float = Field(default=0.25, ge=0.0, le=1.0)
    community_impact: float = Field(default=0.25, ge=0.0, le=1.0)
    accessibility_loss: float = Field(default=0.25, ge=0.0, le=1.0)
    evidence_uncertainty: float = Field(default=0.15, ge=0.0, le=1.0)
    evidence_age: float = Field(default=0.10, ge=0.0, le=1.0)


class CommunityPriority(StrictModel):
    community_id: str
    community_name: str
    community_name_ta: str
    locality: LocalityName
    overall_score: float = Field(..., ge=0.0, le=1.0)
    components: PriorityScoreComponents
    category: SeverityLevel
    supporting_evidence: list[str]
    explanation: str
    explanation_ta: str


class NboScoreComponents(StrictModel):
    uncertainty: float = Field(..., ge=0.0, le=1.0)
    severity: float = Field(..., ge=0.0, le=1.0)
    isolation_impact: float = Field(..., ge=0.0, le=1.0)
    evidence_staleness: float = Field(..., ge=0.0, le=1.0)
    coverage_gap: float = Field(..., ge=0.0, le=1.0)


class NboWeights(StrictModel):
    w1_uncertainty: float = Field(default=0.28, ge=0.0, le=1.0)
    w2_severity: float = Field(default=0.22, ge=0.0, le=1.0)
    w3_isolation: float = Field(default=0.24, ge=0.0, le=1.0)
    w4_staleness: float = Field(default=0.14, ge=0.0, le=1.0)
    w5_coverage_gap: float = Field(default=0.12, ge=0.0, le=1.0)


class ObservationRecommendation(StrictModel):
    id: str = Field(..., min_length=1)
    rank: int = Field(..., ge=1)
    target_name: str = Field(..., min_length=1)
    target_name_ta: str = Field(..., min_length=1)
    locality: LocalityName
    target_location: GeoPoint
    target_road_id: str | None = None
    lenslock_score: float = Field(..., ge=0.0, le=1.0)
    score_components: NboScoreComponents
    expected_uncertainty_reduction: float = Field(..., ge=0.0, le=1.0)
    communities_impacted: int = Field(..., ge=0)
    related_hazard: str = "Unverified flood ambiguity"
    recommended_asset: Literal["uav_recon", "navic_ground_scout", "amphibious_unit"]
    recommended_action: str
    recommended_action_ta: str
    rationale: str = Field(..., min_length=1)
    rationale_ta: str = Field(..., min_length=1)


class WetlandZone(StrictModel):
    id: str
    name: str
    name_ta: str
    is_flood_zone: Literal[False] = False
    note: str
    coordinates: list[GeoPoint]


class UavCoverageZone(StrictModel):
    id: str
    name: str
    source_id: str
    captured_at: datetime
    is_live_uav: bool = False
    coordinates: list[GeoPoint]


class ActivityEvent(StrictModel):
    id: str
    timestamp: datetime
    event_type: Literal[
        "uav_started",
        "uav_waypoint",
        "uav_completed",
        "uav_stopped",
        "observation_submitted",
        "observation_verified",
        "road_closed",
        "road_restored",
        "weights_changed",
        "nbo_reranked",
        "blind_spot_resolved",
        "demo_reset",
    ]
    description: str
    description_ta: str
    locality: str
    ref_id: str | None = None


class GnssPositionStatus(StrictModel):
    position_acquired: bool
    navic_capable_receiver: bool
    navic_signals_observed: bool
    acquisition_method: Literal[
        "manual_entry",
        "browser_geolocation",
        "navic_hardware",
        "simulated_fixture",
    ]
    lat: float | None = None
    lng: float | None = None
    accuracy_meters: float | None = None
    constellation_note: str


class AnalysisResult(StrictModel):
    analysis_id: str = Field(..., min_length=1)
    generated_at: datetime
    pilot_region: str = Field(..., min_length=1)
    gnss_mode: str = Field(..., min_length=1)
    network_connectivity_index: float = Field(..., ge=0.0, le=1.0)
    mean_uncertainty_index: float = Field(..., ge=0.0, le=1.0)
    critical_hazard_count: int = Field(..., ge=0)
    isolated_community_count: int = Field(..., ge=0)
    observations: list[Observation]
    hazards: list[Hazard]
    road_segments: list[RoadSegment]
    communities: list[Community]
    blind_spots: list[BlindSpot]
    community_priorities: list[CommunityPriority]
    recommendations: list[ObservationRecommendation]
    wetland_zones: list[WetlandZone]
    uav_coverage_zones: list[UavCoverageZone]
    nbo_weights: NboWeights
    priority_weights: PriorityWeights
    change_summary: list[str]
    activity_events: list[ActivityEvent] = Field(default_factory=list)
    ai_situation_brief: str = Field(..., min_length=1)
    ai_brief_mode: Literal["gemini_live", "simulated_fallback"] = "simulated_fallback"


class HealthResponse(StrictModel):
    status: Literal["ok"]
    service: str
    version: str
    pilot_region: str
    gnss_primary: str
    gemini_configured: bool
    timestamp: datetime


class PilotDatasetResponse(StrictModel):
    pilot_region: str
    localities: list[LocalityName]
    observations: list[Observation]
    hazards: list[Hazard]
    road_segments: list[RoadSegment]
    communities: list[Community]
    wetland_zones: list[WetlandZone] = Field(default_factory=list)
    uav_coverage_zones: list[UavCoverageZone] = Field(default_factory=list)


class AnalysisRequest(StrictModel):
    locality_filter: LocalityName | None = None
    max_recommendations: int = Field(default=3, ge=1, le=10)
    include_ai_brief: bool = True
    locale: Literal["en", "ta"] = "en"
    nbo_weights: NboWeights | None = None
    priority_weights: PriorityWeights | None = None


class EventCreateRequest(StrictModel):
    event_type: Literal[
        "uav_started",
        "uav_waypoint",
        "uav_completed",
        "uav_stopped",
        "observation_submitted",
        "observation_verified",
        "road_closed",
        "road_restored",
        "weights_changed",
        "nbo_reranked",
        "blind_spot_resolved",
        "demo_reset",
    ]
    description: str = Field(..., min_length=2)
    description_ta: str = Field(..., min_length=2)
    locality: str = "Pilot Region"
    ref_id: str | None = None


class UavFootprintRequest(StrictModel):
    mission_id: str = Field(..., min_length=1)
    zone_name: str = Field(..., min_length=1)
    coordinates: list[GeoPoint] = Field(..., min_length=3)


class ObservationCreateRequest(StrictModel):
    locality: LocalityName
    title: str = Field(..., min_length=2)
    observation_type: Literal[
        "surface_flooding",
        "drain_overflow",
        "road_obstruction",
        "substation_risk",
        "structural_damage",
        "clear_corridor",
    ]
    lat: float = Field(..., ge=12.80, le=13.20)
    lng: float = Field(..., ge=80.05, le=80.35)
    observation_timestamp: datetime
    source_type: Literal[
        "uav_optical",
        "uav_thermal",
        "ground_unit",
        "citizen_report",
        "gauge_telemetry",
        "sar_satellite",
    ]
    uncertainty_radius_m: float = Field(..., ge=1.0, le=500.0)
    water_depth_cm: float = Field(default=25.0, ge=0.0, le=500.0)
    severity: SeverityLevel = "moderate"
    notes: str = ""
    image_filename: str | None = None
    image_base64: str | None = None
    uav_mission_id: str | None = None
    gnss_constellation: GnssConstellation = "Multi-GNSS"
    navic_lock: bool = False


class ObservationVerifyRequest(StrictModel):
    verification_status: Literal["simulated", "unverified", "verified"]
    human_review_status: Literal["pending", "approved", "flagged"]


class RoadToggleRequest(StrictModel):
    road_id: str = Field(..., min_length=1)


class PositioningUpdateRequest(StrictModel):
    acquisition_method: Literal[
        "manual_entry",
        "browser_geolocation",
        "navic_hardware",
        "simulated_fixture",
    ]
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    accuracy_meters: float | None = Field(default=None, ge=0.0)
    navic_capable_receiver: bool = False
    navic_signals_observed: bool = False


class AiBriefRequest(StrictModel):
    locality_filter: LocalityName | None = None
    locale: Literal["en", "ta"] = "en"


class AiBriefResponse(StrictModel):
    brief: str
    model: str
    mode: Literal["gemini_live", "simulated_fallback"]
    generated_at: datetime
