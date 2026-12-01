from datetime import datetime, timezone

from shapely.geometry import Point, Polygon

from app.engines.uncertainty_engine import midpoint_of_segment
from app.models.schemas import (
    BlindSpot,
    Community,
    Hazard,
    NboScoreComponents,
    NboWeights,
    Observation,
    ObservationRecommendation,
    RoadSegment,
    UavCoverageZone,
)


def recommend_next_observations(
    road_segments: list[RoadSegment],
    communities: list[Community],
    observations: list[Observation],
    hazards: list[Hazard],
    blind_spots: list[BlindSpot],
    uav_zones: list[UavCoverageZone],
    weights: NboWeights | None = None,
    limit: int = 3,
) -> list[ObservationRecommendation]:
    """LENSLOCK Next-Best Observation (NBO) transparent decision-support scorer."""
    w = weights or NboWeights()
    w_sum = max(
        0.001,
        w.w1_uncertainty + w.w2_severity + w.w3_isolation + w.w4_staleness + w.w5_coverage_gap,
    )
    now = max([o.provenance.captured_at for o in observations] or [datetime.now(timezone.utc)])
    uav_polys = [Polygon([(p.lng, p.lat) for p in z.coordinates]) for z in uav_zones if len(z.coordinates) >= 3]

    scored: list[
        tuple[float, RoadSegment, NboScoreComponents, int, str, float]
    ] = []

    for seg in road_segments:
        mid = midpoint_of_segment(seg)
        # 1. Uncertainty [0,1]
        unc = min(1.0, max(0.0, seg.uncertainty_score))

        # 2. Severity [0,1]
        linked_hazards = [h for h in hazards if seg.id in h.affected_road_ids]
        sev_bonus = 0.2 if any(h.severity == "critical" for h in linked_hazards) else 0.0
        sev = min(1.0, max(seg.flood_risk, sev_bonus + (0.6 if linked_hazards else 0.0)))

        # 3. Isolation impact [0,1]
        impacted_coms = [
            com
            for com in communities
            if com.nearest_node in (seg.from_node, seg.to_node)
            or seg.from_node in com.shortest_path_nodes
            or seg.to_node in com.shortest_path_nodes
        ]
        if impacted_coms:
            isolation = min(
                1.0,
                max(c.isolation_risk for c in impacted_coms)
                + (0.15 if seg.simulated_closed or seg.status == "blocked" else 0.0),
            )
        else:
            isolation = 0.25 if seg.is_critical_corridor else 0.1

        # 4. Evidence staleness [0,1]
        nearby_obs = [
            o
            for o in observations
            if ((o.location.lat - mid.lat) ** 2 + (o.location.lng - mid.lng) ** 2) ** 0.5 * 111_000.0
            <= 550.0
        ]
        if nearby_obs:
            newest = max(o.provenance.captured_at for o in nearby_obs)
            age_h = max(
                0.0,
                (
                    now.replace(tzinfo=timezone.utc)
                    - (newest if newest.tzinfo else newest.replace(tzinfo=timezone.utc))
                ).total_seconds()
                / 3600.0,
            )
            verified_discount = 0.45 if any(o.verification_status == "verified" for o in nearby_obs) else 1.0
            staleness = min(1.0, (age_h / 3.0) * verified_discount)
        else:
            staleness = 0.9

        # 5. Coverage gap [0,1]
        pt = Point(mid.lng, mid.lat)
        in_uav = any(poly.contains(pt) for poly in uav_polys)
        seg_bs = [bs for bs in blind_spots if bs.related_road_id == seg.id or bs.locality == seg.locality]
        coverage_gap = 0.25 if in_uav else 0.78
        if any(bs.category in ("conflicting_reports", "no_recent_obs") for bs in seg_bs):
            coverage_gap = min(1.0, coverage_gap + 0.15)

        score = (
            w.w1_uncertainty * unc
            + w.w2_severity * sev
            + w.w3_isolation * isolation
            + w.w4_staleness * staleness
            + w.w5_coverage_gap * coverage_gap
        ) / w_sum
        score = round(min(1.0, max(0.0, score)), 3)

        related_haz = linked_hazards[0].title if linked_hazards else "Corridor passability ambiguity"
        scored.append(
            (
                score,
                seg,
                NboScoreComponents(
                    uncertainty=round(unc, 3),
                    severity=round(sev, 3),
                    isolation_impact=round(isolation, 3),
                    evidence_staleness=round(staleness, 3),
                    coverage_gap=round(coverage_gap, 3),
                ),
                len(impacted_coms),
                related_haz,
                round(min(0.85, 0.35 + 0.5 * unc), 2),
            )
        )

    scored.sort(key=lambda item: item[0], reverse=True)

    recommendations: list[ObservationRecommendation] = []
    for idx, (score, seg, comps, impacted, rel_haz, info_gain) in enumerate(scored[:limit], start=1):
        if comps.coverage_gap >= 0.7:
            asset = "uav_recon"
            action = "Deploy nadir UAV optical/thermal verification pass"
            action_ta = "வானூர்தி (UAV) நேரடி கீழ்நோக்கு ஆய்வு அனுப்பவும்"
        elif seg.flood_risk >= 0.75:
            asset = "amphibious_unit"
            action = "Dispatch high-clearance / amphibious scout to confirm depth"
            action_ta = "நீர்-நில மீட்புக் குழு மூலம் நீரின் ஆழத்தை உறுதிசெய்யவும்"
        else:
            asset = "navic_ground_scout"
            action = "Send NavIC ground unit for visual curb-level check"
            action_ta = "நேவிக் தரைக் குழு மூலம் நேரடி சாலை ஆய்வு செய்யவும்"

        recommendations.append(
            ObservationRecommendation(
                id=f"NBO-{idx:02d}-{seg.id}",
                rank=idx,
                target_name=seg.name,
                target_name_ta=seg.name_ta,
                locality=seg.locality,
                target_location=midpoint_of_segment(seg),
                target_road_id=seg.id,
                lenslock_score=score,
                score_components=comps,
                expected_uncertainty_reduction=info_gain,
                communities_impacted=impacted,
                related_hazard=rel_haz,
                recommended_asset=asset,
                recommended_action=action,
                recommended_action_ta=action_ta,
                rationale=(
                    f"Heuristic NBO={score:.2f} (Unc {comps.uncertainty:.2f}, Sev {comps.severity:.2f}, "
                    f"Iso {comps.isolation_impact:.2f}, Gap {comps.coverage_gap:.2f}) impacting {impacted} community path(s)."
                ),
                rationale_ta=(
                    f"NBO மதிப்பெண் {score:.2f} (நிச்சயமற்றது {comps.uncertainty:.2f}, தனிமை {comps.isolation_impact:.2f}); "
                    f"{impacted} சமூகப் பாதைகளைப் பாதிக்கிறது."
                ),
            )
        )
    return recommendations
