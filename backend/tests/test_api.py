from datetime import datetime, timezone

from fastapi.testclient import TestClient

from app.main import app
from app.models.schemas import AnalysisResult, HealthResponse, PilotDatasetResponse

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    parsed = HealthResponse.model_validate(response.json())
    assert parsed.status == "ok"
    assert "NavIC" in parsed.gnss_primary


def test_pilot_dataset_contract() -> None:
    response = client.get("/api/pilot/dataset")
    assert response.status_code == 200
    parsed = PilotDatasetResponse.model_validate(response.json())
    assert set(parsed.localities) == {"Velachery", "Pallikaranai", "Madipakkam"}
    assert len(parsed.wetland_zones) >= 1
    assert parsed.wetland_zones[0].is_flood_zone is False


def test_analysis_run_and_nbo_requirements() -> None:
    client.post("/api/demo/reset")
    response = client.post(
        "/api/analysis/run",
        json={"max_recommendations": 3, "include_ai_brief": True},
    )
    assert response.status_code == 200
    result = AnalysisResult.model_validate(response.json())
    assert len(result.recommendations) >= 3
    assert len(result.blind_spots) >= 1
    assert len(result.community_priorities) == len(result.communities)


def test_road_closure_and_restoration_changes_networkx_connectivity() -> None:
    client.post("/api/demo/reset")
    baseline = AnalysisResult.model_validate(
        client.post("/api/analysis/run", json={"max_recommendations": 3}).json()
    )

    # Close both corridors into Pallikaranai Marsh Ward 188 to trigger isolation
    assert client.post("/api/network/close-road", json={"road_id": "RD-PAL-02"}).status_code == 200
    assert client.post("/api/network/close-road", json={"road_id": "RD-PAL-01"}).status_code == 200

    after_close = AnalysisResult.model_validate(
        client.post("/api/analysis/run", json={"max_recommendations": 3}).json()
    )
    assert after_close.network_connectivity_index < baseline.network_connectivity_index
    pal_ward = next(c for c in after_close.communities if c.id == "COM-PAL-01")
    assert pal_ward.access_status == "cut_off"

    # Restore roads and verify connectivity recovers
    assert client.post("/api/network/restore-road", json={"road_id": "RD-PAL-01"}).status_code == 200
    assert client.post("/api/network/restore-road", json={"road_id": "RD-PAL-02"}).status_code == 200
    restored = AnalysisResult.model_validate(
        client.post("/api/analysis/run", json={"max_recommendations": 3}).json()
    )
    assert restored.network_connectivity_index == baseline.network_connectivity_index


def test_observation_submission_updates_nbo_dynamically() -> None:
    client.post("/api/demo/reset")
    before = AnalysisResult.model_validate(
        client.post("/api/analysis/run", json={"max_recommendations": 5}).json()
    )
    top_before = before.recommendations[0]

    # Submit high-confidence clear observation on the #1 NBO corridor
    sub = client.post(
        "/api/observations",
        json={
            "locality": top_before.locality,
            "title": "Nadir Verification Pass",
            "observation_type": "clear_corridor",
            "lat": top_before.target_location.lat,
            "lng": top_before.target_location.lng,
            "observation_timestamp": datetime.now(timezone.utc).isoformat(),
            "source_type": "uav_optical",
            "uncertainty_radius_m": 6.0,
            "water_depth_cm": 5.0,
            "severity": "low",
            "notes": "Verified passable shoulder",
            "gnss_constellation": "NavIC+GPS",
            "navic_lock": True,
        },
    )
    assert sub.status_code == 200
    obs_id = sub.json()["id"]
    assert client.patch(
        f"/api/observations/{obs_id}/verify",
        json={"verification_status": "verified", "human_review_status": "approved"},
    ).status_code == 200

    after = AnalysisResult.model_validate(
        client.post("/api/analysis/run", json={"max_recommendations": 10}).json()
    )
    assert after.recommendations[0].target_road_id != top_before.target_road_id
    target_after = next(r for r in after.recommendations if r.target_road_id == top_before.target_road_id)
    assert target_after.lenslock_score < top_before.lenslock_score


def test_strict_contract_rejects_extra_fields() -> None:
    response = client.post("/api/analysis/run", json={"unexpected_field": True})
    assert response.status_code == 422


def test_nbo_weights_normalization_and_events() -> None:
    client.post("/api/demo/reset")
    res = client.post(
        "/api/analysis/run",
        json={
            "max_recommendations": 3,
            "locale": "ta",
            "nbo_weights": {
                "w1_uncertainty": 0.0,
                "w2_severity": 0.0,
                "w3_isolation": 0.0,
                "w4_staleness": 0.0,
                "w5_coverage_gap": 0.0,
            },
        },
    )
    assert res.status_code == 200
    parsed = AnalysisResult.model_validate(res.json())
    assert abs(parsed.nbo_weights.w1_uncertainty - 0.2) < 0.01
    assert len(parsed.activity_events) >= 1
    assert "மாதிரி" in parsed.ai_situation_brief


def test_uav_footprint_and_event_endpoints() -> None:
    client.post("/api/demo/reset")
    fp = client.post(
        "/api/uav/footprint",
        json={
            "mission_id": "M1",
            "zone_name": "Live UAV Sweep",
            "coordinates": [
                {"lat": 12.95, "lng": 80.21},
                {"lat": 12.95, "lng": 80.216},
                {"lat": 12.946, "lng": 80.216},
                {"lat": 12.946, "lng": 80.21},
            ],
        },
    )
    assert fp.status_code == 200
    assert fp.json()["is_live_uav"] is True

    evt = client.post(
        "/api/events",
        json={
            "event_type": "uav_started",
            "description": "UAV Mission M1 started",
            "description_ta": "UAV பணி M1 தொடங்கியது",
            "locality": "Pallikaranai",
            "ref_id": "M1",
        },
    )
    assert evt.status_code == 200
    assert evt.json()["event_type"] == "uav_started"
