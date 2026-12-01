from datetime import datetime, timezone

from shapely.geometry import LineString, Point, Polygon

from app.models.schemas import (
    BlindSpot,
    Community,
    GeoPoint,
    Hazard,
    Observation,
    RoadSegment,
    UavCoverageZone,
)


def _dist_m(a: GeoPoint, b: GeoPoint) -> float:
    return ((a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2) ** 0.5 * 111_000.0


def _age_hours(ts: datetime, ref: datetime) -> float:
    ts_utc = ts.astimezone(timezone.utc) if ts.tzinfo else ts.replace(tzinfo=timezone.utc)
    ref_utc = ref.astimezone(timezone.utc) if ref.tzinfo else ref.replace(tzinfo=timezone.utc)
    return round(max(0.0, (ref_utc - ts_utc).total_seconds() / 3600.0), 2)


def compute_mean_uncertainty(observations: list[Observation], road_segments: list[RoadSegment]) -> float:
    """Compute bounded [0, 1] mean geographic & road uncertainty index."""
    obs_scores = [
        min(1.0, 0.55 * obs.uncertainty.dead_angle_index + 0.45 * (1.0 - obs.uncertainty.confidence))
        for obs in observations
    ]
    road_scores = [seg.uncertainty_score for seg in road_segments]
    combined = obs_scores + road_scores
    if not combined:
        return 0.0
    return round(sum(combined) / len(combined), 3)


def segment_hazard_proximity_m(segment: RoadSegment, hazard: Hazard) -> float:
    """Approximate metric distance between a road polyline and hazard epicenter using Shapely."""
    line = LineString([(p.lng, p.lat) for p in segment.coordinates])
    pt = Point(hazard.location.lng, hazard.location.lat)
    return round(line.distance(pt) * 111_000.0, 1)


def midpoint_of_segment(segment: RoadSegment) -> GeoPoint:
    coords = segment.coordinates
    mid = coords[len(coords) // 2]
    return GeoPoint(lat=mid.lat, lng=mid.lng)


def detect_blind_spots(
    observations: list[Observation],
    road_segments: list[RoadSegment],
    communities: list[Community],
    uav_zones: list[UavCoverageZone],
) -> list[BlindSpot]:
    """DEAD ANGLE engine: identify missing, stale, conflicting, or occluded intelligence."""
    now = max(
        [o.provenance.captured_at for o in observations] or [datetime.now(timezone.utc)]
    )
    uav_polys = [Polygon([(p.lng, p.lat) for p in z.coordinates]) for z in uav_zones if len(z.coordinates) >= 3]
    blind_spots: list[BlindSpot] = []

    # 1. Stale observations & 4. High-severity with low confidence
    for obs in observations:
        age = _age_hours(obs.provenance.captured_at, now)
        if age >= 1.5 and obs.verification_status != "verified":
            blind_spots.append(
                BlindSpot(
                    id=f"BS-STALE-{obs.id}",
                    locality=obs.locality,
                    category="stale_obs",
                    title=f"Stale evidence at {obs.title}",
                    title_ta=f"பழைய தரவு: {obs.title_ta}",
                    location=obs.location,
                    radius_meters=max(35.0, obs.uncertainty.cep_meters),
                    reason=f"Observation is {age:.1f}h old without fresh confirmation.",
                    reason_ta=f"இந்தத் தகவல் {age:.1f} மணி நேரம் பழமையானது.",
                    evidence_age_hours=age,
                    potential_severity=obs.severity,
                    confidence=obs.uncertainty.confidence,
                    recommended_action="Dispatch UAV nadir pass or NavIC scout to refresh.",
                    recommended_action_ta="புதிய வானூர்தி அல்லது நேவிக் கள ஆய்வு அனுப்பவும்.",
                )
            )
        if obs.severity in ("high", "critical") and obs.uncertainty.confidence < 0.65:
            blind_spots.append(
                BlindSpot(
                    id=f"BS-LOWCONF-{obs.id}",
                    locality=obs.locality,
                    category="high_sev_low_conf",
                    title=f"High-severity low-confidence signal ({obs.id})",
                    title_ta=f"குறைந்த நம்பகத்தன்மை கொண்ட முக்கிய எச்சரிக்கை ({obs.id})",
                    location=obs.location,
                    radius_meters=max(40.0, obs.uncertainty.cep_meters),
                    reason=obs.uncertainty.ambiguity_reason,
                    reason_ta=obs.uncertainty.ambiguity_reason,
                    evidence_age_hours=age,
                    potential_severity=obs.severity,
                    confidence=obs.uncertainty.confidence,
                    recommended_action="Verify water depth & passability before routing rescue.",
                    recommended_action_ta="மீட்பு வாகனத்தை அனுப்பும் முன் நீரின் ஆழத்தை உறுதிசெய்யவும்.",
                )
            )

    # 3. Conflicting reports within 250m
    for i, a in enumerate(observations):
        for b in observations[i + 1 :]:
            if _dist_m(a.location, b.location) <= 250.0:
                if a.passability_estimate != b.passability_estimate and "unknown" in (
                    a.passability_estimate,
                    b.passability_estimate,
                ) or (
                    {a.passability_estimate, b.passability_estimate} == {"passable", "impassable"}
                ):
                    blind_spots.append(
                        BlindSpot(
                            id=f"BS-CONF-{a.id}-{b.id}",
                            locality=a.locality,
                            category="conflicting_reports",
                            title=f"Conflicting reports ({a.id} vs {b.id})",
                            title_ta=f"முரண்பட்ட தகவல்கள் ({a.id} vs {b.id})",
                            location=a.location,
                            radius_meters=max(45.0, max(a.uncertainty.cep_meters, b.uncertainty.cep_meters)),
                            reason=f"{a.provenance.source_type} ({a.passability_estimate}) conflicts with {b.provenance.source_type} ({b.passability_estimate}).",
                            reason_ta=f"இரு தகவல்களுக்கு இடையே முரண்பாடு உள்ளது ({a.passability_estimate} / {b.passability_estimate}).",
                            evidence_age_hours=_age_hours(a.provenance.captured_at, now),
                            potential_severity="high",
                            confidence=min(a.uncertainty.confidence, b.uncertainty.confidence),
                            recommended_action="Prioritize tie-breaker visual inspection.",
                            recommended_action_ta="நேரடி காட்சி ஆய்வுக்கு முன்னுரிமை அளிக்கவும்.",
                        )
                    )

    # 1. Areas with no recent observations & 6. Insufficient UAV coverage
    for seg in road_segments:
        mid = midpoint_of_segment(seg)
        nearby_obs = [o for o in observations if _dist_m(o.location, mid) <= 450.0]
        if not nearby_obs:
            blind_spots.append(
                BlindSpot(
                    id=f"BS-NOOBS-{seg.id}",
                    locality=seg.locality,
                    category="no_recent_obs",
                    title=f"Unobserved corridor: {seg.name}",
                    title_ta=f"தரவு இல்லாத சாலை: {seg.name_ta}",
                    location=mid,
                    radius_meters=60.0,
                    reason="No recent field or aerial observation within 450m of corridor.",
                    reason_ta="450 மீட்டருக்குள் சமீபத்திய கண்காணிப்பு தரவு இல்லை.",
                    evidence_age_hours=4.0,
                    potential_severity="moderate" if seg.flood_risk < 0.6 else "high",
                    confidence=round(1.0 - seg.uncertainty_score, 2),
                    recommended_action="Run quick optical sweep along road segment.",
                    recommended_action_ta="இந்தச் சாலையில் உடனடி ஆய்வு நடத்தவும்.",
                    related_road_id=seg.id,
                )
            )
        elif seg.is_critical_corridor and uav_polys:
            pt = Point(mid.lng, mid.lat)
            if not any(poly.contains(pt) for poly in uav_polys):
                blind_spots.append(
                    BlindSpot(
                        id=f"BS-UAV-{seg.id}",
                        locality=seg.locality,
                        category="insufficient_uav_coverage",
                        title=f"Outside UAV coverage: {seg.name}",
                        title_ta=f"UAV கண்காணிப்புக்கு வெளியே: {seg.name_ta}",
                        location=mid,
                        radius_meters=55.0,
                        reason="Critical corridor lies outside verified UAV footprint.",
                        reason_ta="முக்கிய சாலை தற்போதைய UAV வரம்பிற்கு வெளியே உள்ளது.",
                        evidence_age_hours=2.5,
                        potential_severity="high" if seg.flood_risk >= 0.6 else "moderate",
                        confidence=round(1.0 - seg.uncertainty_score, 2),
                        recommended_action="Extend UAV corridor pass to cover segment.",
                        recommended_action_ta="UAV கண்காணிப்புப் பகுதியை இந்தச் சாலை வரை நீட்டிக்கவும்.",
                        related_road_id=seg.id,
                    )
                )

    # 5. Communities with incomplete accessibility info
    for com in communities:
        if com.access_status == "uncertain":
            blind_spots.append(
                BlindSpot(
                    id=f"BS-COM-{com.id}",
                    locality=com.locality,
                    category="incomplete_community_access",
                    title=f"Incomplete access telemetry: {com.name}",
                    title_ta=f"முழுமையற்ற அணுகல் தகவல்: {com.name_ta}",
                    location=com.location,
                    radius_meters=50.0,
                    reason="Connecting road segments lack verified passability confirmation.",
                    reason_ta="இணைப்புச் சாலைகளின் நிலை இன்னும் உறுதிப்படுத்தப்படவில்லை.",
                    evidence_age_hours=2.0,
                    potential_severity="critical" if com.vulnerability_index >= 0.8 else "high",
                    confidence=0.45,
                    recommended_action="Verify ingress route to nearest shelter/hospital.",
                    recommended_action_ta="முகாம் / மருத்துவமனைக்கான அணுகல் வழியை உறுதிப்படுத்தவும்.",
                )
            )

    return blind_spots
