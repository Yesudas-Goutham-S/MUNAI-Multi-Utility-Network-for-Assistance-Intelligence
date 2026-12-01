from datetime import datetime, timezone
from uuid import uuid4

from app.core.config import get_settings
from app.data.state_store import state_store
from app.engines.lenslock_engine import recommend_next_observations
from app.engines.network_engine import evaluate_network_and_communities
from app.engines.priority_engine import compute_community_priorities
from app.engines.uncertainty_engine import compute_mean_uncertainty, detect_blind_spots
from app.models.schemas import AnalysisRequest, AnalysisResult, NboWeights, PriorityWeights
from app.services.gemini_service import generate_situation_brief


def normalize_nbo_weights(weights: NboWeights | None) -> NboWeights:
    raw = weights or NboWeights()
    total = (
        raw.w1_uncertainty
        + raw.w2_severity
        + raw.w3_isolation
        + raw.w4_staleness
        + raw.w5_coverage_gap
    )
    if total <= 0.0:
        return NboWeights(
            w1_uncertainty=0.2,
            w2_severity=0.2,
            w3_isolation=0.2,
            w4_staleness=0.2,
            w5_coverage_gap=0.2,
        )
    return NboWeights(
        w1_uncertainty=round(raw.w1_uncertainty / total, 4),
        w2_severity=round(raw.w2_severity / total, 4),
        w3_isolation=round(raw.w3_isolation / total, 4),
        w4_staleness=round(raw.w4_staleness / total, 4),
        w5_coverage_gap=round(raw.w5_coverage_gap / total, 4),
    )


def run_analysis(request: AnalysisRequest) -> AnalysisResult:
    """Execute end-to-end NetworkX, Dead Angle, Priority, and NBO analysis."""
    settings = get_settings()
    observations, hazards, roads, communities, wetlands, uavs = state_store.snapshot(
        request.locality_filter
    )

    nbo_weights = normalize_nbo_weights(request.nbo_weights)
    prio_weights = request.priority_weights or PriorityWeights()

    # 1. NetworkX road connectivity & community isolation (runs on full road network)
    _, _, all_roads, all_coms, _, _ = state_store.snapshot(None)
    connectivity_index, _, evaluated_all_coms = evaluate_network_and_communities(all_roads, all_coms)

    eval_map = {c.id: c for c in evaluated_all_coms}
    communities = [eval_map.get(c.id, c) for c in communities]
    isolated_count = sum(1 for c in communities if c.access_status in ("cut_off", "uncertain"))

    display_roads = (
        [r for r in roads if r.locality == request.locality_filter]
        if request.locality_filter
        else roads
    )

    # 2. Dead Angle blind-spot detection
    blind_spots = detect_blind_spots(observations, display_roads, communities, uavs)
    mean_uncertainty = compute_mean_uncertainty(observations, display_roads)

    # 3. Community Priority scoring
    priorities = compute_community_priorities(
        communities=communities,
        hazards=hazards,
        observations=observations,
        road_segments=display_roads,
        weights=prio_weights,
    )

    # 4. Next-Best Observation (NBO) scoring
    recommendations = recommend_next_observations(
        road_segments=display_roads,
        communities=communities,
        observations=observations,
        hazards=hazards,
        blind_spots=blind_spots,
        uav_zones=uavs,
        weights=nbo_weights,
        limit=request.max_recommendations,
    )

    # Track ranking & connectivity changes in structured events
    current_order = [r.target_road_id or r.id for r in recommendations]
    if (
        not request.locality_filter
        and state_store.previous_nbo_order
        and state_store.previous_nbo_order != current_order
        and recommendations
    ):
        top = recommendations[0]
        state_store._push_event(
            "nbo_reranked",
            f"NBO ranking updated: #1 is {top.target_name} ({top.lenslock_score:.2f}).",
            f"NBO வரிசை மாறியது: முதன்மை இலக்கு {top.target_name_ta} ({top.lenslock_score:.2f}).",
            top.locality,
            top.target_road_id or top.id,
        )
    if not request.locality_filter:
        state_store.previous_nbo_order = current_order
        state_store.previous_connectivity = connectivity_index

    if request.include_ai_brief:
        brief_resp = generate_situation_brief(
            hazards=hazards,
            recommendations=recommendations,
            priorities=priorities,
            communities=communities,
            connectivity_index=connectivity_index,
            mean_uncertainty=mean_uncertainty,
            locale=request.locale,
        )
        brief = brief_resp.brief
        brief_mode = brief_resp.mode
    else:
        brief = "Operational brief skipped per request."
        brief_mode = "simulated_fallback"

    critical_count = sum(1 for h in hazards if h.severity == "critical")
    region_label = request.locality_filter or settings.munai_pilot_region

    return AnalysisResult(
        analysis_id=f"MUNAI-{uuid4().hex[:8].upper()}",
        generated_at=datetime.now(timezone.utc),
        pilot_region=region_label,
        gnss_mode=f"NavIC-first ({state_store.positioning.acquisition_method})",
        network_connectivity_index=connectivity_index,
        mean_uncertainty_index=mean_uncertainty,
        critical_hazard_count=critical_count,
        isolated_community_count=isolated_count,
        observations=observations,
        hazards=hazards,
        road_segments=display_roads,
        communities=communities,
        blind_spots=blind_spots,
        community_priorities=priorities,
        recommendations=recommendations,
        wetland_zones=wetlands,
        uav_coverage_zones=uavs,
        nbo_weights=nbo_weights,
        priority_weights=prio_weights,
        change_summary=list(state_store.change_log[:5]),
        activity_events=list(state_store.activity_events[:25]),
        ai_situation_brief=brief,
        ai_brief_mode=brief_mode,
    )
