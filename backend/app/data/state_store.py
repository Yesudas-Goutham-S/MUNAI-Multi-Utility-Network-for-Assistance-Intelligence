from copy import deepcopy
from datetime import datetime, timezone
from threading import Lock
from uuid import uuid4

from app.data.loader import load_pilot_dataset
from app.models.schemas import (
    ActivityEvent,
    Community,
    EventCreateRequest,
    EvidenceProvenance,
    GeoPoint,
    GeographicUncertainty,
    GnssPositionStatus,
    Hazard,
    LocalityName,
    Observation,
    ObservationCreateRequest,
    ObservationVerifyRequest,
    PositioningUpdateRequest,
    RoadSegment,
    UavCoverageZone,
    UavFootprintRequest,
    WetlandZone,
)


class SimulationStateStore:
    """Thread-safe in-memory state for reproducible MUNAI demonstration workflows."""

    def __init__(self) -> None:
        self._lock = Lock()
        self.observations: list[Observation] = []
        self.hazards: list[Hazard] = []
        self.road_segments: list[RoadSegment] = []
        self.communities: list[Community] = []
        self.wetland_zones: list[WetlandZone] = []
        self.uav_coverage_zones: list[UavCoverageZone] = []
        self.positioning: GnssPositionStatus = GnssPositionStatus(
            position_acquired=True,
            navic_capable_receiver=False,
            navic_signals_observed=False,
            acquisition_method="simulated_fixture",
            lat=12.9610,
            lng=80.2120,
            accuracy_meters=18.0,
            constellation_note="Simulated South Chennai baseline fixture (NavIC hardware not attached).",
        )
        self.previous_nbo_order: list[str] = []
        self.previous_connectivity: float | None = None
        self.change_log: list[str] = []
        self.activity_events: list[ActivityEvent] = []
        self.reset()

    def _push_event(
        self,
        event_type: ActivityEvent.__annotations__["event_type"] if False else str,
        description: str,
        description_ta: str,
        locality: str,
        ref_id: str | None = None,
    ) -> ActivityEvent:
        evt = ActivityEvent(
            id=f"EVT-{uuid4().hex[:6].upper()}",
            timestamp=datetime.now(timezone.utc),
            event_type=event_type,  # type: ignore[arg-type]
            description=description,
            description_ta=description_ta,
            locality=locality,
            ref_id=ref_id,
        )
        self.activity_events.insert(0, evt)
        self.activity_events = self.activity_events[:30]
        self.change_log.insert(0, description)
        self.change_log = self.change_log[:15]
        return evt

    def reset(self) -> None:
        with self._lock:
            base = deepcopy(load_pilot_dataset())
            self.observations = base.observations
            self.hazards = base.hazards
            self.road_segments = base.road_segments
            self.communities = base.communities
            self.wetland_zones = base.wetland_zones
            self.uav_coverage_zones = base.uav_coverage_zones
            self.positioning = GnssPositionStatus(
                position_acquired=True,
                navic_capable_receiver=False,
                navic_signals_observed=False,
                acquisition_method="simulated_fixture",
                lat=12.9610,
                lng=80.2120,
                accuracy_meters=18.0,
                constellation_note="Simulated South Chennai baseline fixture (NavIC hardware not attached).",
            )
            self.previous_nbo_order = []
            self.previous_connectivity = None
            self.change_log = []
            self.activity_events = []
            self._push_event(
                "demo_reset",
                "Demo baseline initialized for Velachery–Pallikaranai–Madipakkam.",
                "வேளச்சேரி–பள்ளிக்கரணை–மடிப்பாக்கம் அடிப்படை மாதிரி மீட்டமைக்கப்பட்டது.",
                "Pilot Region",
                "BASELINE",
            )

    def snapshot(
        self, locality: LocalityName | None = None
    ) -> tuple[
        list[Observation],
        list[Hazard],
        list[RoadSegment],
        list[Community],
        list[WetlandZone],
        list[UavCoverageZone],
    ]:
        with self._lock:
            obs = deepcopy(self.observations)
            haz = deepcopy(self.hazards)
            roads = deepcopy(self.road_segments)
            coms = deepcopy(self.communities)
            wetlands = deepcopy(self.wetland_zones)
            uavs = deepcopy(self.uav_coverage_zones)

        if locality is None:
            return obs, haz, roads, coms, wetlands, uavs
        return (
            [o for o in obs if o.locality == locality],
            [h for h in haz if h.locality == locality],
            roads,
            [c for c in coms if c.locality == locality],
            wetlands,
            uavs,
        )

    def record_event(self, req: EventCreateRequest) -> ActivityEvent:
        with self._lock:
            return self._push_event(
                req.event_type,
                req.description,
                req.description_ta,
                req.locality,
                req.ref_id,
            )

    def upsert_uav_footprint(self, req: UavFootprintRequest) -> UavCoverageZone:
        with self._lock:
            zone_id = f"UAV-LIVE-{req.mission_id}"
            zone = UavCoverageZone(
                id=zone_id,
                name=req.zone_name,
                source_id=f"SIM-UAV-{req.mission_id}",
                captured_at=datetime.now(timezone.utc),
                is_live_uav=True,
                coordinates=req.coordinates,
            )
            self.uav_coverage_zones = [
                z for z in self.uav_coverage_zones if z.id != zone_id
            ] + [zone]
            return deepcopy(zone)

    def add_observation(
        self,
        req: ObservationCreateRequest,
        detection_label: str,
        confidence: float,
    ) -> Observation:
        with self._lock:
            now = datetime.now(timezone.utc)
            obs_id = f"OBS-OP-{len(self.observations) + 1:03d}"
            passability = "impassable" if req.water_depth_cm >= 50 else "caution"
            if req.observation_type == "clear_corridor":
                passability = "passable"
            dead_angle = round(min(1.0, max(0.05, req.uncertainty_radius_m / 80.0)), 2)

            obs = Observation(
                id=obs_id,
                locality=req.locality,
                title=req.title,
                title_ta=f"{req.title} (மாதிரி பதிவு)",
                observation_type=req.observation_type,
                location=GeoPoint(lat=req.lat, lng=req.lng),
                water_depth_cm=req.water_depth_cm,
                passability_estimate=passability,
                detection_label=detection_label,
                severity=req.severity,
                submission_timestamp=now,
                verification_status="simulated" if req.uav_mission_id else "unverified",
                human_review_status="pending",
                image_filename=req.image_filename,
                uav_mission_id=req.uav_mission_id,
                is_simulated=True,
                uncertainty=GeographicUncertainty(
                    cep_meters=req.uncertainty_radius_m,
                    dead_angle_index=dead_angle,
                    confidence=confidence,
                    uncertainty_polygon=[],
                    ambiguity_reason=req.notes or "Operator submitted field/UAV evidence",
                ),
                provenance=EvidenceProvenance(
                    source_id=f"SIM-UAV-{req.uav_mission_id}"
                    if req.uav_mission_id
                    else f"OP-{req.source_type.upper()}",
                    source_type=req.source_type,
                    captured_at=req.observation_timestamp,
                    gnss_constellation=req.gnss_constellation,
                    navic_lock=req.navic_lock,
                    hdop=round(max(0.8, req.uncertainty_radius_m / 12.0), 2),
                    sensor_angle_deg=15.0 if req.source_type == "ground_unit" else 22.0,
                    occlusion_factor=round(dead_angle * 0.55, 2),
                    notes=req.notes or "LensLock submission",
                ),
            )
            self.observations.insert(0, obs)

            resolved_road: str | None = None
            for seg in self.road_segments:
                mid = seg.coordinates[len(seg.coordinates) // 2]
                dist_deg = ((mid.lat - req.lat) ** 2 + (mid.lng - req.lng) ** 2) ** 0.5
                if dist_deg * 111_000.0 <= 550.0:
                    prev_unc = seg.uncertainty_score
                    seg.evidence_ref = obs_id
                    seg.uncertainty_score = round(
                        min(seg.uncertainty_score, max(0.10, 1.0 - confidence)), 2
                    )
                    if seg.uncertainty_score < prev_unc - 0.15:
                        resolved_road = seg.id
                    if req.observation_type == "clear_corridor":
                        seg.flood_risk = round(max(0.1, seg.flood_risk - 0.35), 2)
                        if not seg.simulated_closed:
                            seg.status = "open"
                    elif req.severity in ("high", "critical"):
                        seg.flood_risk = round(min(0.95, max(seg.flood_risk, 0.72)), 2)

            evt_type = "uav_waypoint" if req.uav_mission_id else "observation_submitted"
            self._push_event(
                evt_type,
                f"Observation {obs_id}: {req.title} (Conf {int(confidence * 100)}%).",
                f"ஆய்வு {obs_id}: {req.title} (நம்பகத்தன்மை {int(confidence * 100)}%).",
                req.locality,
                obs_id,
            )
            if resolved_road:
                self._push_event(
                    "blind_spot_resolved",
                    f"Uncertainty reduced along {resolved_road} from {obs_id}.",
                    f"{obs_id} மூலம் {resolved_road} சாலையின் நிச்சயமற்ற தன்மை குறைந்தது.",
                    req.locality,
                    resolved_road,
                )
            return obs

    def verify_observation(self, obs_id: str, req: ObservationVerifyRequest) -> Observation | None:
        with self._lock:
            for obs in self.observations:
                if obs.id == obs_id:
                    obs.verification_status = req.verification_status
                    obs.human_review_status = req.human_review_status
                    if req.verification_status == "verified":
                        obs.uncertainty.confidence = round(min(0.96, obs.uncertainty.confidence + 0.25), 2)
                        obs.uncertainty.dead_angle_index = round(
                            max(0.10, obs.uncertainty.dead_angle_index - 0.30), 2
                        )
                        for seg in self.road_segments:
                            if seg.evidence_ref == obs_id:
                                seg.uncertainty_score = round(
                                    max(0.12, 1.0 - obs.uncertainty.confidence), 2
                                )
                    self._push_event(
                        "observation_verified",
                        f"Observation {obs_id} marked {req.verification_status} ({req.human_review_status}).",
                        f"ஆய்வு {obs_id} {req.verification_status} என குறிக்கப்பட்டது.",
                        obs.locality,
                        obs_id,
                    )
                    return deepcopy(obs)
        return None

    def close_road(self, road_id: str) -> RoadSegment | None:
        with self._lock:
            for seg in self.road_segments:
                if seg.id == road_id:
                    seg.simulated_closed = True
                    seg.status = "blocked"
                    self._push_event(
                        "road_closed",
                        f"Simulated closure on {seg.id} ({seg.name}).",
                        f"{seg.id} ({seg.name_ta}) சாலை மூடல் உருவகப்படுத்தப்பட்டது.",
                        seg.locality,
                        seg.id,
                    )
                    return deepcopy(seg)
        return None

    def restore_road(self, road_id: str) -> RoadSegment | None:
        with self._lock:
            for seg in self.road_segments:
                if seg.id == road_id:
                    seg.simulated_closed = False
                    seg.status = "restricted" if seg.flood_risk >= 0.5 else "open"
                    if seg.uncertainty_score >= 0.7:
                        seg.status = "uncertain"
                    self._push_event(
                        "road_restored",
                        f"Restored road {seg.id} ({seg.name}).",
                        f"{seg.id} ({seg.name_ta}) சாலை மீண்டும் திறக்கப்பட்டது.",
                        seg.locality,
                        seg.id,
                    )
                    return deepcopy(seg)
        return None

    def update_positioning(self, req: PositioningUpdateRequest) -> GnssPositionStatus:
        with self._lock:
            acquired = req.lat is not None and req.lng is not None
            if req.acquisition_method == "browser_geolocation":
                note = (
                    "Browser Geolocation API provides OS fused coordinates only; "
                    "not proof of NavIC satellite tracking."
                )
            elif req.acquisition_method == "navic_hardware":
                note = (
                    "Android/External NavIC GNSS receiver reported L5/S-band measurements."
                    if req.navic_signals_observed
                    else "NavIC-capable receiver detected; awaiting NavIC satellite signal lock."
                )
            elif req.acquisition_method == "manual_entry":
                note = "Operator manual coordinate entry (NavIC receiver not verified)."
            else:
                note = "Simulated South Chennai baseline fixture."

            self.positioning = GnssPositionStatus(
                position_acquired=acquired,
                navic_capable_receiver=req.navic_capable_receiver,
                navic_signals_observed=req.navic_signals_observed,
                acquisition_method=req.acquisition_method,
                lat=req.lat,
                lng=req.lng,
                accuracy_meters=req.accuracy_meters,
                constellation_note=note,
            )
            return deepcopy(self.positioning)


state_store = SimulationStateStore()
