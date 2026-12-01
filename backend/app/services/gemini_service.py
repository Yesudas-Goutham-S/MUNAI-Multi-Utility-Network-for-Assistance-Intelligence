import base64
import json
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.models.schemas import (
    AiBriefResponse,
    Community,
    CommunityPriority,
    Hazard,
    ObservationCreateRequest,
    ObservationRecommendation,
)


class _GeminiObsSchema(BaseModel):
    detection_label: str = Field(..., min_length=3)
    confidence: float = Field(..., ge=0.1, le=0.98)


def _deterministic_brief(
    hazards: list[Hazard],
    recommendations: list[ObservationRecommendation],
    priorities: list[CommunityPriority],
    communities: list[Community],
    connectivity_index: float,
    mean_uncertainty: float,
    locale: Literal["en", "ta"],
) -> str:
    critical_count = sum(1 for h in hazards if h.severity == "critical")
    affected_coms = sum(1 for c in communities if c.access_status in ("degraded", "cut_off", "uncertain"))
    top_nbo = recommendations[0] if recommendations else None
    top_com = priorities[0] if priorities else None

    if locale == "ta":
        target_line = (
            f"முதன்மை NBO இலக்கு: {top_nbo.target_name_ta} (மதிப்பெண் {top_nbo.lenslock_score:.2f}); "
            f"பரிந்துரை: {top_nbo.recommended_action_ta}."
            if top_nbo
            else "தற்போது NBO ஆய்வு இலக்குகள் இல்லை."
        )
        com_line = (
            f"அதிக முன்னுரிமை சமூகம்: {top_com.community_name_ta} ({top_com.overall_score:.2f})."
            if top_com
            else ""
        )
        return (
            f"[மாதிரி சூழ்நிலை சுருக்கம்] {len(hazards)} செயலில் உள்ள அபாயங்கள் ({critical_count} அவசரம்). "
            f"{affected_coms} சமூகங்களுக்கு அணுகல் பாதிப்பு/சரிபார்ப்பு தேவை. "
            f"வலையமைப்பு இணைப்பு {int(connectivity_index * 100)}%, சராசரி நிச்சயமற்ற தன்மை {int(mean_uncertainty * 100)}%. "
            f"{com_line} {target_line} குறிப்பு: இது உருவகப்படுத்தப்பட்ட தரவுகளின் அடிப்படையிலான முடிவு-ஆதரவு சுருக்கம்."
        )

    target_line = (
        f"Highest-ranked inspection target is {top_nbo.target_name} (NBO {top_nbo.lenslock_score:.2f}) "
        f"due to uncertainty ({top_nbo.score_components.uncertainty:.2f}) and isolation impact "
        f"({top_nbo.score_components.isolation_impact:.2f}). Recommended action: {top_nbo.recommended_action}."
        if top_nbo
        else "No inspection targets queued."
    )
    com_line = (
        f"Top-priority community: {top_com.community_name} (score {top_com.overall_score:.2f})."
        if top_com
        else ""
    )
    return (
        f"[Simulated Scenario] MUNAI tracks {len(hazards)} active hazard(s) ({critical_count} critical), "
        f"with {affected_coms} community/communities degraded, cut off, or needing access verification. "
        f"Network connectivity is {int(connectivity_index * 100)}% and mean uncertainty is {int(mean_uncertainty * 100)}%. "
        f"{com_line} {target_line} Caveat: confidence depends on simulated fixture freshness."
    )


def analyze_observation_evidence(req: ObservationCreateRequest) -> tuple[str, float]:
    """Use Gemini (if configured) for visual explanation, else clear simulated deterministic fallback."""
    settings = get_settings()
    base_conf = round(max(0.38, min(0.93, 0.90 - (req.uncertainty_radius_m / 120.0))), 2)
    source_tag = "SIMULATED UAV" if req.uav_mission_id else req.source_type
    fallback_label = (
        f"Simulated analysis ({source_tag}: {req.observation_type.replace('_', ' ')}, "
        f"depth ~{req.water_depth_cm:.0f}cm)"
    )

    if not settings.gemini_api_key:
        return fallback_label, base_conf

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.gemini_api_key)
        parts: list[object] = [
            f"Inspect this flood emergency report for {req.locality}, Chennai. "
            f"Reported type: {req.observation_type}, water depth: {req.water_depth_cm} cm, notes: {req.notes}. "
            "Return concise detection_label and confidence (0.1 to 0.95)."
        ]
        if req.image_base64 and "," in req.image_base64:
            header, b64 = req.image_base64.split(",", 1)
            mime = "image/jpeg"
            if "image/png" in header:
                mime = "image/png"
            parts.append(types.Part.from_bytes(data=base64.b64decode(b64), mime_type=mime))

        resp = client.models.generate_content(
            model=settings.gemini_model,
            contents=parts,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=_GeminiObsSchema,
            ),
        )
        parsed = _GeminiObsSchema.model_validate(json.loads(resp.text or "{}"))
        return parsed.detection_label, parsed.confidence
    except Exception:
        return fallback_label, base_conf


def generate_situation_brief(
    hazards: list[Hazard],
    recommendations: list[ObservationRecommendation],
    priorities: list[CommunityPriority] | None = None,
    communities: list[Community] | None = None,
    connectivity_index: float = 1.0,
    mean_uncertainty: float = 0.5,
    locale: Literal["en", "ta"] = "en",
) -> AiBriefResponse:
    """Generate operational intelligence brief via Gemini API or rich deterministic fallback."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    prios = priorities or []
    coms = communities or []

    if not settings.gemini_api_key:
        return AiBriefResponse(
            brief=_deterministic_brief(
                hazards,
                recommendations,
                prios,
                coms,
                connectivity_index,
                mean_uncertainty,
                locale,
            ),
            model=settings.gemini_model,
            mode="simulated_fallback",
            generated_at=now,
        )

    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key)
        lang_label = "Tamil" if locale == "ta" else "English"
        top = recommendations[0] if recommendations else None
        top_com = prios[0] if prios else None
        prompt = (
            "You are MUNAI emergency flood operations intelligence for Velachery-Pallikaranai-Madipakkam, Chennai. "
            f"Write a crisp 3-sentence operational brief in {lang_label} labeled [Simulated Scenario]. "
            "Do not invent road closures. "
            f"Hazards: {len(hazards)}, Connectivity: {int(connectivity_index*100)}%, Uncertainty: {int(mean_uncertainty*100)}%. "
            f"Top community: {top_com.community_name if top_com else 'None'} ({top_com.overall_score if top_com else 0}). "
            f"Top NBO target: {top.target_name if top else 'None'} (score={top.lenslock_score if top else 0})."
        )
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
        )
        text = (response.text or "").strip()
        if not text:
            raise ValueError("Empty Gemini response")
        return AiBriefResponse(
            brief=text,
            model=settings.gemini_model,
            mode="gemini_live",
            generated_at=now,
        )
    except Exception:
        return AiBriefResponse(
            brief=_deterministic_brief(
                hazards,
                recommendations,
                prios,
                coms,
                connectivity_index,
                mean_uncertainty,
                locale,
            ),
            model=settings.gemini_model,
            mode="simulated_fallback",
            generated_at=now,
        )
