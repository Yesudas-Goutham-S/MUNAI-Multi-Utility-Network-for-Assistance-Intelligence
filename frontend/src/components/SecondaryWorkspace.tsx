import { useState } from "react";

import type { Locale, TranslationDictionary } from "../i18n/translations";
import { formatPct } from "../modules/lenslock";
import type { UavMissionDefinition, UavSimState } from "../modules/uavMissions";
import type {
  AnalysisResult,
  GnssPositionStatus,
  ObservationCreateRequest,
} from "../services/types";
import type { WorkspaceView } from "./LeftTaskbar";
import { LensLockPanel } from "./LensLockPanel";
import { UavMissionPanel } from "./UavMissionPanel";

interface SecondaryWorkspaceProps {
  view: Exclude<WorkspaceView, "overview">;
  t: TranslationDictionary;
  locale: Locale;
  analysis: AnalysisResult;
  positioning: GnssPositionStatus | null;
  uavMissions: UavMissionDefinition[];
  selectedMission: UavMissionDefinition;
  uavState: UavSimState;
  onSelectMission: (id: string) => void;
  onUavStart: () => void;
  onUavPause: () => void;
  onUavResume: () => void;
  onUavStop: () => void;
  onUavReset: () => void;
  onSubmitObservation: (payload: ObservationCreateRequest) => Promise<void>;
  onVerifyObservation: (
    obsId: string,
    verification: "verified" | "unverified",
    review: "approved" | "flagged",
  ) => Promise<void>;
  onCloseRoad: (roadId: string) => Promise<void>;
  onRestoreRoad: (roadId: string) => Promise<void>;
  onFocusRoad: (lat: number, lng: number) => void;
  onUpdatePositioning: (payload: {
    acquisition_method: "manual_entry" | "browser_geolocation" | "navic_hardware" | "simulated_fixture";
    lat?: number | null;
    lng?: number | null;
    accuracy_meters?: number | null;
    navic_capable_receiver?: boolean;
    navic_signals_observed?: boolean;
  }) => Promise<void>;
}

export function SecondaryWorkspace({
  view,
  t,
  locale,
  analysis,
  positioning,
  uavMissions,
  selectedMission,
  uavState,
  onSelectMission,
  onUavStart,
  onUavPause,
  onUavResume,
  onUavStop,
  onUavReset,
  onSubmitObservation,
  onVerifyObservation,
  onCloseRoad,
  onRestoreRoad,
  onFocusRoad,
  onUpdatePositioning,
}: SecondaryWorkspaceProps) {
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
    <section className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] p-4">
      {view === "uav" && (
        <UavMissionPanel
          t={t}
          locale={locale}
          missions={uavMissions}
          selectedMission={selectedMission}
          uavState={uavState}
          onSelectMission={onSelectMission}
          onStart={onUavStart}
          onPause={onUavPause}
          onResume={onUavResume}
          onStop={onUavStop}
          onReset={onUavReset}
        />
      )}

      {view === "lenslock" && (
        <LensLockPanel
          t={t}
          locale={locale}
          observations={analysis.observations}
          onSubmitObservation={onSubmitObservation}
          onVerifyObservation={onVerifyObservation}
        />
      )}

      {view === "roads" && (
        <div>
          <h2 className="mb-3 border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
            {t.corridorTitle} ({analysis.road_segments.length})
          </h2>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {analysis.road_segments.map((r) => {
              const mid = r.coordinates[Math.floor(r.coordinates.length / 2)];
              const closed = r.simulated_closed || r.status === "blocked";
              return (
                <div
                  key={r.id}
                  className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/50 p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onFocusRoad(mid.lat, mid.lng)}
                      className="text-left font-semibold text-[#292D27] hover:text-[#354B32] hover:underline"
                    >
                      {r.id} · {locale === "ta" ? r.name_ta : r.name}
                    </button>
                    {closed ? (
                      <button
                        type="button"
                        onClick={() => void onRestoreRoad(r.id)}
                        className="shrink-0 rounded bg-[#43805B] px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF]"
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
                  <div className="mt-1.5 text-[11px] text-[#77796E]">
                    {r.from_node} ↔ {r.to_node} · {t.statusLabels[r.status]} · {r.length_m}m · Risk{" "}
                    {formatPct(r.flood_risk)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "deadAngle" && (
        <div>
          <h2 className="mb-3 border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
            {t.deadAngleTitle} ({analysis.blind_spots.length})
          </h2>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {analysis.blind_spots.map((bs) => (
              <div
                key={bs.id}
                className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#292D27]">
                    {locale === "ta" ? bs.title_ta : bs.title}
                  </span>
                  <span className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-1.5 py-0.5 text-[10px] text-[#C28A35]">
                    {bs.category.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#77796E]">
                  {locale === "ta" ? bs.reason_ta : bs.reason}
                </p>
                <div className="mt-1.5 text-[11px] text-[#354B32]">
                  {locale === "ta" ? bs.recommended_action_ta : bs.recommended_action}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === "gnss" && positioning && (
        <div className="space-y-3 text-xs">
          <h2 className="border-b border-[#EAE5D9] pb-2 text-sm font-bold text-[#292D27]">
            {t.gnssTitle}
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5">
              <div className="text-[11px] text-[#77796E]">Position Acquired</div>
              <div className="font-semibold">{positioning.position_acquired ? "Yes" : "No"}</div>
            </div>
            <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5">
              <div className="text-[11px] text-[#77796E]">NavIC Receiver</div>
              <div className="font-semibold">
                {positioning.navic_capable_receiver ? "Detected" : "Not Detected"}
              </div>
            </div>
            <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5">
              <div className="text-[11px] text-[#77796E]">NavIC Signals</div>
              <div className="font-semibold">
                {positioning.navic_signals_observed ? "Observed" : "Not Observed"}
              </div>
            </div>
          </div>
          <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/40 p-2.5 text-[11px]">
            <div>
              Source: <strong>{positioning.acquisition_method}</strong>
              {positioning.lat !== null && positioning.lng !== null
                ? ` · (${positioning.lat.toFixed(4)}, ${positioning.lng.toFixed(4)})`
                : ""}
              {positioning.accuracy_meters !== null
                ? ` · ±${positioning.accuracy_meters.toFixed(1)}m`
                : ""}
            </div>
            <div className="mt-1 text-[#77796E]">{positioning.constellation_note}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBrowserGeo}
              className="rounded border border-[#354B32] bg-[#FFFFFF] px-2.5 py-1.5 font-semibold text-[#354B32] hover:bg-[#F4F1E8]"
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
              className="rounded bg-[#354B32] px-2.5 py-1.5 font-semibold text-[#FFFFFF]"
            >
              {t.saveManualGeoBtn}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
