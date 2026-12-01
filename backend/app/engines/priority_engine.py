from datetime import datetime, timezone

from app.models.schemas import (
    Community,
    CommunityPriority,
    GeoPoint,
    Hazard,
    Observation,
    PriorityScoreComponents,
    PriorityWeights,
    RoadSegment,
    SeverityLevel,
)


def _dist_m(a: GeoPoint, b: GeoPoint) -> float:
    return ((a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2) ** 0.5 * 111_000.0


def _sev_score(sev: SeverityLevel) -> float:
    return {"low": 0.25, "moderate": 0.5, "high": 0.78, "critical": 1.0}[sev]


def _category(score: float) -> SeverityLevel:
    if score >= 0.72:
        return "critical"
    if score >= 0.52:
        return "high"
    if score >= 0.32:
        return "moderate"
    return "low"


def compute_community_priorities(
    communities: list[Community],
    hazards: list[Hazard],
    observations: list[Observation],
    road_segments: list[RoadSegment],
    weights: PriorityWeights | None = None,
) -> list[CommunityPriority]:
    """Transparent weighted Community Priority scoring (heuristic, non-ML)."""
    w = weights or PriorityWeights()
    w_sum = max(
        0.001,
        w.hazard_severity
        + w.community_impact
        + w.accessibility_loss
        + w.evidence_uncertainty
        + w.evidence_age,
    )
    now = max([o.provenance.captured_at for o in observations] or [datetime.now(timezone.utc)])

    results: list[CommunityPriority] = []
    for com in communities:
        nearby_haz = [h for h in hazards if _dist_m(h.location, com.location) <= 900.0]
        nearby_obs = [o for o in observations if _dist_m(o.location, com.location) <= 900.0]
        adj_roads = [r for r in road_segments if com.nearest_node in (r.from_node, r.to_node)]

        haz_sev = max([_sev_score(h.severity) for h in nearby_haz], default=0.2)
        pop_norm = min(1.0, com.population_at_risk / 8500.0)
        impact = round(0.5 * pop_norm + 0.5 * com.vulnerability_index, 3)

        acc_loss = com.isolation_risk
        unc = (
            sum(r.uncertainty_score for r in adj_roads) / len(adj_roads)
            if adj_roads
            else 0.5
        )
        if nearby_obs:
            ages = [
                max(
                    0.0,
                    (
                        now.replace(tzinfo=timezone.utc)
                        - (
                            o.provenance.captured_at
                            if o.provenance.captured_at.tzinfo
                            else o.provenance.captured_at.replace(tzinfo=timezone.utc)
                        )
                    ).total_seconds()
                    / 3600.0,
                )
                for o in nearby_obs
            ]
            age_norm = min(1.0, min(ages) / 4.0)
        else:
            age_norm = 0.85

        raw = (
            w.hazard_severity * haz_sev
            + w.community_impact * impact
            + w.accessibility_loss * acc_loss
            + w.evidence_uncertainty * unc
            + w.evidence_age * age_norm
        ) / w_sum
        overall = round(min(1.0, max(0.0, raw)), 3)

        evidence_ids = [h.id for h in nearby_haz] + [o.id for o in nearby_obs]
        if not evidence_ids:
            evidence_ids = [r.id for r in adj_roads]

        cat = _category(overall)
        results.append(
            CommunityPriority(
                community_id=com.id,
                community_name=com.name,
                community_name_ta=com.name_ta,
                locality=com.locality,
                overall_score=overall,
                components=PriorityScoreComponents(
                    hazard_severity=round(haz_sev, 3),
                    community_impact=round(impact, 3),
                    accessibility_loss=round(acc_loss, 3),
                    evidence_uncertainty=round(unc, 3),
                    evidence_age=round(age_norm, 3),
                ),
                category=cat,
                supporting_evidence=evidence_ids[:4],
                explanation=(
                    f"Access is {com.access_status} ({com.population_at_risk:,} residents); "
                    f"weighted by accessibility loss ({acc_loss:.2f}) and hazard severity ({haz_sev:.2f})."
                ),
                explanation_ta=(
                    f"அணுகல் நிலை: {com.access_status} ({com.population_at_risk:,} மக்கள்); "
                    f"அணுகல் இழப்பு ({acc_loss:.2f}) மற்றும் அபாய தீவிரம் ({haz_sev:.2f}) அடிப்படையில் வரிசை."
                ),
            )
        )

    results.sort(key=lambda item: item.overall_score, reverse=True)
    return results
