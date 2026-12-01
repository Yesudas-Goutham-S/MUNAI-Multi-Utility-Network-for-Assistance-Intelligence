# MUNAI Architecture & API Contract (Phase 1 Foundation)

## Core Concept: DEAD ANGLE × LENSLOCK
- **DEAD ANGLE:** Regions with high hazard/connectivity uncertainty due to sensor occlusion, cloud/canopy cover, oblique drone angles, or NavIC/multi-GNSS multipath degradation.
- **LENSLOCK:** Active observation selection that prioritizes the next inspection target maximizing expected reduction in road-network isolation uncertainty per unit of responder travel cost.

## Strict JSON Contracts
All backend endpoints enforce strict Pydantic v2 models (`extra="forbid"`):
- `GET /api/health` → `HealthResponse`
- `GET /api/pilot/dataset` → `PilotDatasetResponse`
- `POST /api/analysis/run` → `AnalysisResult` (accepts `AnalysisRequest`)
- `POST /api/ai/brief` → `AiBriefResponse` (server-side Gemini API with deterministic offline fallback when `GEMINI_API_KEY` is unset)

## Pilot Localities (Chennai)
1. **Velachery (வேளச்சேரி)** — Dense residential/commercial basin & MRTS corridor
2. **Pallikaranai (பள்ளிக்கரணை)** — Ramsar marshland & causeway bottleneck
3. **Madipakkam (மடிப்பாக்கம்)** — Low-lying residential grid & lake surplus channels
