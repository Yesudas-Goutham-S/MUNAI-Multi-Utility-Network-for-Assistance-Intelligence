import { useState } from "react";

import type { Locale, TranslationDictionary } from "../i18n/translations";
import type { UavMissionDefinition, UavSimState } from "../modules/uavMissions";
import type { AnalysisResult, NboWeights } from "../services/types";
import type { SelectedMapFeature } from "./MapViewport";
import { normalizeWeightsWithPivot } from "./RecommendationQueue";

interface IntelligenceSidebarProps {
  t: TranslationDictionary;
  locale: Locale;
  analysis: AnalysisResult | null;
  weights: NboWeights;
  onChangeWeights: (next: NboWeights, changedLabel?: string) => void;
  onResetWeights: () => void;
  onSaveWeights: () => void;
  selectedFeature: SelectedMapFeature | null;
  onSelectFeature: (feature: SelectedMapFeature | null) => void;
  onFocusLocation: (lat: number, lng: number, zoom?: number) => void;
  onCloseRoad: (roadId: string) => Promise<void>;
  onRestoreRoad: (roadId: string) => Promise<void>;
  uavMission: UavMissionDefinition;
  uavState: UavSimState;
}

export function IntelligenceSidebar({
  t,
  locale,
  analysis,
  weights,
  onChangeWeights,
  onResetWeights,
  onSaveWeights,
  selectedFeature,
  onSelectFeature,
  onFocusLocation,
  onCloseRoad,
  onRestoreRoad,
  uavMission,
  uavState,
}: IntelligenceSidebarProps) {
  const [savedToast, setSavedToast] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);

  const effective = analysis?.nbo_weights ?? weights;
  const recommendations = analysis?.recommendations ?? [];
  const events = analysis?.activity_events ?? [];
  const visibleEvents = showAllEvents ? events : events.slice(0, 4);

  const handleSlider = (field: keyof NboWeights, label: string, rawVal: number) => {
    const normalized = normalizeWeightsWithPivot(weights, field, rawVal);
    onChangeWeights(normalized, `${label} -> ${normalized[field].toFixed(2)}`);
  };

  const handleSave = () => {
    onSaveWeights();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const renderInspector = () => {
    if (!selectedFeature || !analysis) return null;

    if (selectedFeature.kind === "road") {
      const road = analysis.road_segments.find((r) => r.id === selectedFeature.id);
      if (!road) return null;
      const closed = road.simulated_closed || road.status === "blocked";
      return (
        <div className="mt-2.5 rounded border border-[#354B32]/40 bg-[#F4F1E8] p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#354B32]">{t.inspectorTitle}: {road.id}</span>
            <button
              type="button"
              onClick={() => onSelectFeature(null)}
              className="text-[11px] text-[#77796E] hover:text-[#292D27]"
            >
              ×
            </button>
          </div>
          <div className="mt-1 font-medium text-[#292D27]">
            {locale === "ta" ? road.name_ta : road.name}
          </div>
          <div className="mt-0.5 text-[11px] text-[#77796E]">
            {road.from_node} ↔ {road.to_node} · {t.statusLabels[road.status]} · {road.length_m}m
          </div>
          <div className="mt-2 flex gap-2">
            {closed ? (
              <button
                type="button"
                onClick={() => void onRestoreRoad(road.id)}
                className="rounded bg-[#43805B] px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF]"
              >
                {t.restoreRoadBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onCloseRoad(road.id)}
                className="rounded border border-[#B84D42] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#B84D42]"
              >
                {t.closeRoadBtn}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selectedFeature.kind === "uav") {
      return (
        <div className="mt-2.5 rounded border border-[#354B32]/40 bg-[#F4F1E8] p-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#354B32]">UAV ({uavMission.id})</span>
            <button type="button" onClick={() => onSelectFeature(null)} className="text-[#77796E]">
              ×
            </button>
          </div>
          <div className="mt-1 text-[11px] text-[#292D27]">
            {t.uavStatusLabels[uavState.status]} · Hdg {uavState.headingDeg}° · Alt {uavState.altitudeM}m · Bat{" "}
            {uavState.batteryPct.toFixed(0)}%
          </div>
        </div>
      );
    }

    if (selectedFeature.kind === "hazard") {
      const haz = analysis.hazards.find((h) => h.id === selectedFeature.id);
      if (!haz) return null;
      return (
        <div className="mt-2.5 rounded border border-[#C47B55]/50 bg-[#F4F1E8] p-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#B84D42]">{haz.id}</span>
            <button type="button" onClick={() => onSelectFeature(null)} className="text-[#77796E]">
              ×
            </button>
          </div>
          <div className="mt-1 font-medium">{locale === "ta" ? haz.title_ta : haz.title}</div>
          <div className="text-[11px] text-[#77796E]">
            CEP {haz.uncertainty.cep_meters}m · {haz.uncertainty.ambiguity_reason}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <aside className="flex flex-col gap-3">
      {/* 1. Next-Best Observation */}
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] p-3.5">
        <div className="border-b border-[#EAE5D9] pb-2">
          <h2 className="text-sm font-bold text-[#354B32]">{t.nboTitle}</h2>
          <p className="text-xs text-[#77796E]">{t.nboSubtitle}</p>
        </div>

        <div className="mt-2.5 space-y-2">
          {recommendations.map((rec) => {
            const active = selectedFeature?.kind === "nbo" && selectedFeature.id === rec.id;
            return (
              <div
                key={rec.id}
                className={`rounded border p-2.5 text-xs transition-colors ${
                  active
                    ? "border-[#354B32] bg-[#F4F1E8]"
                    : "border-[#E5E0D3] bg-[#F4F1E8]/55"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#354B32]">
                    #{rec.rank} · {t.localityLabels[rec.locality]}
                  </span>
                  <span className="rounded bg-[#354B32] px-2 py-0.5 text-[11px] font-semibold text-[#FFFFFF]">
                    {rec.lenslock_score.toFixed(2)}
                  </span>
                </div>
                <div className="mt-1 font-semibold text-[#292D27]">
                  {locale === "ta" ? rec.target_name_ta : rec.target_name}
                </div>
                <div className="mt-0.5 text-[11px] text-[#77796E]">
                  {locale === "ta" ? rec.rationale_ta : rec.rationale}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-[#737B45]">
                    {t.assetLabels[rec.recommended_asset]}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFeature({ kind: "nbo", id: rec.id });
                      onFocusLocation(rec.target_location.lat, rec.target_location.lng, 15);
                    }}
                    className="rounded border border-[#354B32] bg-[#FFFFFF] px-2 py-0.5 font-medium text-[#354B32] hover:bg-[#354B32] hover:text-[#FFFFFF]"
                  >
                    {t.zoomToTargetBtn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <details className="mt-2.5 rounded border border-[#EAE5D9] bg-[#F4F1E8]/50 p-2 text-xs">
          <summary className="cursor-pointer font-semibold text-[#354B32]">
            {t.nboWeightsHeading}
          </summary>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onResetWeights}
              className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-0.5 text-[11px]"
            >
              {t.nboResetWeightsBtn}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded bg-[#354B32] px-2 py-0.5 text-[11px] text-[#FFFFFF]"
            >
              {t.nboSaveWeightsBtn}
            </button>
            {savedToast && <span className="text-[11px] text-[#43805B]">{t.nboSavedNotice}</span>}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            {(
              [
                ["w1_uncertainty", "w1 Uncertainty"],
                ["w2_severity", "w2 Severity"],
                ["w3_isolation", "w3 Isolation"],
                ["w4_staleness", "w4 Staleness"],
                ["w5_coverage_gap", "w5 Coverage Gap"],
              ] as [keyof NboWeights, string][]
            ).map(([field, label]) => (
              <label key={field} className="flex flex-col gap-0.5">
                <span>
                  {label}: <strong>{effective[field].toFixed(2)}</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={weights[field]}
                  onChange={(e) => handleSlider(field, label, Number(e.target.value))}
                  className="accent-[#354B32]"
                />
              </label>
            ))}
          </div>
        </details>
      </div>

      {/* 2. Operational Intelligence Brief (+ Selected Map Feature Inspector) */}
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#292D27]">{t.aiBriefTitle}</h3>
          <span className="rounded bg-[#F4F1E8] px-2 py-0.5 text-[10px] font-medium text-[#737B45]">
            {analysis?.ai_brief_mode === "gemini_live" ? "Gemini Live" : "Simulated"}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#292D27]">
          {analysis?.ai_situation_brief ?? t.analyzing}
        </p>
        {renderInspector()}
      </div>

      {/* 3. Community Accessibility */}
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] p-3.5">
        <h3 className="border-b border-[#EAE5D9] pb-1.5 text-xs font-bold text-[#292D27]">
          {t.communitiesTitle}
        </h3>
        <div className="mt-2 space-y-1.5 text-xs">
          {analysis?.communities.map((com) => {
            const badge =
              com.access_status === "cut_off"
                ? "bg-[#B84D42] text-[#FFFFFF]"
                : com.access_status === "reachable"
                  ? "bg-[#43805B] text-[#FFFFFF]"
                  : "bg-[#C28A35] text-[#FFFFFF]";
            return (
              <div
                key={com.id}
                className="flex items-center justify-between gap-2 rounded border border-[#EAE5D9] bg-[#F4F1E8]/50 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFeature({ kind: "community", id: com.id });
                      onFocusLocation(com.location.lat, com.location.lng, 15);
                    }}
                    className="truncate text-left font-medium text-[#292D27] hover:text-[#354B32] hover:underline"
                  >
                    {locale === "ta" ? com.name_ta : com.name}
                  </button>
                  <div className="text-[11px] text-[#77796E]">
                    {com.nearest_hospital_or_shelter && com.distance_to_hub_m !== null
                      ? `${com.nearest_hospital_or_shelter} · ${com.distance_to_hub_m}m`
                      : t.noAltRoute}
                  </div>
                </div>
                <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold ${badge}`}>
                  {t.statusLabels[com.access_status]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Recent Activity */}
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] p-3.5">
        <div className="flex items-center justify-between border-b border-[#EAE5D9] pb-1.5">
          <h3 className="text-xs font-bold text-[#292D27]">{t.changesTitle}</h3>
          {events.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllEvents((v) => !v)}
              className="text-[11px] font-medium text-[#354B32]"
            >
              {showAllEvents ? "Show less" : `All (${events.length})`}
            </button>
          )}
        </div>
        {visibleEvents.length === 0 ? (
          <p className="mt-2 text-[11px] text-[#77796E]">{t.eventsEmpty}</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-[11px]">
            {visibleEvents.map((evt) => (
              <li key={evt.id} className="rounded border border-[#EAE5D9] bg-[#F4F1E8]/45 px-2 py-1">
                <div className="flex items-center justify-between text-[10px] text-[#737B45]">
                  <span className="font-semibold">{evt.event_type.replace(/_/g, " ")}</span>
                  <span>{new Date(evt.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="text-[#292D27]">
                  {locale === "ta" ? evt.description_ta : evt.description}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
