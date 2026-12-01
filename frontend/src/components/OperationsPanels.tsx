import { useState } from "react";

import type { Locale, TranslationDictionary } from "../i18n/translations";
import { formatPct } from "../modules/lenslock";
import type { AnalysisResult, GnssPositionStatus } from "../services/types";

interface OperationsPanelsProps {
  t: TranslationDictionary;
  locale: Locale;
  analysis: AnalysisResult;
  positioning: GnssPositionStatus | null;
  onCloseRoad: (roadId: string) => Promise<void>;
  onRestoreRoad: (roadId: string) => Promise<void>;
  onUpdatePositioning: (payload: {
    acquisition_method: "manual_entry" | "browser_geolocation" | "navic_hardware" | "simulated_fixture";
    lat?: number | null;
    lng?: number | null;
    accuracy_meters?: number | null;
    navic_capable_receiver?: boolean;
    navic_signals_observed?: boolean;
  }) => Promise<void>;
}

export function OperationsPanels({
  t,
  locale,
  analysis,
  positioning,
  onCloseRoad,
  onRestoreRoad,
  onUpdatePositioning,
}: OperationsPanelsProps) {
  const [manualLat, setManualLat] = useState(12.961);
  const [manualLng, setManualLng] = useState(80.212);

  const handleBrowserGeo = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void onUpdatePositioning({
          acquisition_method: "browser_geolocation",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy_meters: pos.coords.accuracy,
          navic_capable_receiver: false,
          navic_signals_observed: false,
        });
      },
      () => {
        void onUpdatePositioning({
          acquisition_method: "manual_entry",
          lat: manualLat,
          lng: manualLng,
          accuracy_meters: 25,
          navic_capable_receiver: false,
          navic_signals_observed: false,
        });
      },
    );
  };

  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* Dead Angle / Blind Spots */}
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-4 shadow-xs">
        <h3 className="border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
          {t.deadAngleTitle} ({analysis.blind_spots.length})
        </h3>
        <div className="mt-2.5 max-h-[260px] space-y-2 overflow-y-auto pr-1">
          {analysis.blind_spots.map((bs) => (
            <div key={bs.id} className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#292D27]">
                  {locale === "ta" ? bs.title_ta : bs.title}
                </span>
                <span className="rounded bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-medium text-[#C28A35] border border-[#D9D4C7]">
                  {bs.category.replace(/_/g, " ")}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#77796E]">
                {locale === "ta" ? bs.reason_ta : bs.reason}
              </p>
              <div className="mt-1 flex items-center justify-between text-[11px] text-[#737B45]">
                <span>
                  Age: {bs.evidence_age_hours}h · Conf {formatPct(bs.confidence)}
                </span>
                <span className="font-medium text-[#354B32]">
                  {locale === "ta" ? bs.recommended_action_ta : bs.recommended_action}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Community Isolation & Priority Engine */}
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-4 shadow-xs">
        <h3 className="border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
          {t.communitiesTitle} ({analysis.community_priorities.length})
        </h3>
        <div className="mt-2.5 max-h-[260px] space-y-2 overflow-y-auto pr-1">
          {analysis.community_priorities.map((cp) => {
            const com = analysis.communities.find((c) => c.id === cp.community_id);
            const status = com?.access_status ?? "uncertain";
            const badgeColor =
              status === "cut_off"
                ? "bg-[#B84D42] text-[#FFFFFF]"
                : status === "reachable"
                  ? "bg-[#43805B] text-[#FFFFFF]"
                  : "bg-[#C28A35] text-[#FFFFFF]";
            return (
              <div key={cp.community_id} className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#292D27]">
                    {locale === "ta" ? cp.community_name_ta : cp.community_name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-[#FFFFFF] px-1.5 py-0.5 text-[11px] font-semibold text-[#354B32] border border-[#D9D4C7]">
                      Score {cp.overall_score.toFixed(2)}
                    </span>
                    <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${badgeColor}`}>
                      {t.statusLabels[status]}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-[#77796E]">
                  {locale === "ta" ? cp.explanation_ta : cp.explanation}
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between text-[11px] text-[#354B32]">
                  <span>
                    {com?.nearest_hospital_or_shelter && com.distance_to_hub_m !== null
                      ? `Hub: ${com.nearest_hospital_or_shelter} (${com.distance_to_hub_m}m)`
                      : t.noAltRoute}
                  </span>
                  <span className="text-[#737B45]">
                    {com && com.alternative_route_coords.length >= 2
                      ? "Alt route available"
                      : status === "cut_off"
                        ? t.noAltRoute
                        : ""}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Corridor Network & Road Closure Simulation */}
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-4 shadow-xs">
        <h3 className="border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
          {t.corridorTitle} ({analysis.road_segments.length})
        </h3>
        <div className="mt-2.5 max-h-[260px] space-y-2 overflow-y-auto pr-1">
          {analysis.road_segments.map((r) => (
            <div key={r.id} className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#292D27]">
                  {r.id} · {locale === "ta" ? r.name_ta : r.name}
                </span>
                {r.simulated_closed || r.status === "blocked" ? (
                  <button
                    type="button"
                    onClick={() => void onRestoreRoad(r.id)}
                    className="shrink-0 rounded bg-[#43805B] px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#354B32]"
                  >
                    {t.restoreRoadBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onCloseRoad(r.id)}
                    className="shrink-0 rounded border border-[#B84D42] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#B84D42] hover:bg-[#B84D42] hover:text-[#FFFFFF]"
                  >
                    {t.closeRoadBtn}
                  </button>
                )}
              </div>
              <div className="mt-1 text-[11px] text-[#77796E]">
                {r.from_node} ↔ {r.to_node} · {t.statusLabels[r.status]} · {r.length_m}m · Risk{" "}
                {formatPct(r.flood_risk)} · Simulated Fixture
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* GNSS / NavIC Positioning Status */}
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-4 shadow-xs">
        <h3 className="border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
          {t.gnssTitle}
        </h3>
        {positioning && (
          <div className="mt-2.5 space-y-2.5 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
                <div className="text-[11px] text-[#77796E]">Position Acquired</div>
                <div className="font-semibold text-[#292D27]">
                  {positioning.position_acquired ? "Yes" : "No"}
                </div>
              </div>
              <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
                <div className="text-[11px] text-[#77796E]">NavIC Receiver</div>
                <div className="font-semibold text-[#292D27]">
                  {positioning.navic_capable_receiver ? "Detected" : "Not Detected"}
                </div>
              </div>
              <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
                <div className="text-[11px] text-[#77796E]">NavIC Signals</div>
                <div className="font-semibold text-[#292D27]">
                  {positioning.navic_signals_observed ? "Observed" : "Not Observed"}
                </div>
              </div>
            </div>

            <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/40 p-2 text-[11px] text-[#292D27]">
              <div>
                Source: <span className="font-semibold">{positioning.acquisition_method}</span>
                {positioning.lat !== null && positioning.lng !== null
                  ? ` · (${positioning.lat.toFixed(4)}, ${positioning.lng.toFixed(4)})`
                  : ""}
                {positioning.accuracy_meters !== null ? ` · ±${positioning.accuracy_meters.toFixed(1)}m` : ""}
              </div>
              <div className="mt-1 text-[#77796E]">{positioning.constellation_note}</div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBrowserGeo}
                className="rounded border border-[#354B32] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#354B32] hover:bg-[#F4F1E8]"
              >
                {t.useBrowserGeoBtn}
              </button>
              <input
                type="number"
                step="0.0001"
                value={manualLat}
                onChange={(e) => setManualLat(Number(e.target.value))}
                className="w-24 rounded border border-[#D9D4C7] px-2 py-1"
              />
              <input
                type="number"
                step="0.0001"
                value={manualLng}
                onChange={(e) => setManualLng(Number(e.target.value))}
                className="w-24 rounded border border-[#D9D4C7] px-2 py-1"
              />
              <button
                type="button"
                onClick={() =>
                  void onUpdatePositioning({
                    acquisition_method: "manual_entry",
                    lat: manualLat,
                    lng: manualLng,
                    accuracy_meters: 15,
                    navic_capable_receiver: false,
                    navic_signals_observed: false,
                  })
                }
                className="rounded bg-[#354B32] px-2.5 py-1.5 text-xs font-semibold text-[#FFFFFF]"
              >
                {t.saveManualGeoBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
