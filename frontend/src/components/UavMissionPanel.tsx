import type { Locale, TranslationDictionary } from "../i18n/translations";
import type { UavMissionDefinition, UavSimState } from "../modules/uavMissions";

interface UavMissionPanelProps {
  t: TranslationDictionary;
  locale: Locale;
  missions: UavMissionDefinition[];
  selectedMission: UavMissionDefinition;
  uavState: UavSimState;
  onSelectMission: (missionId: string) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function UavMissionPanel({
  t,
  locale,
  missions,
  selectedMission,
  uavState,
  onSelectMission,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
}: UavMissionPanelProps) {
  const activeWp = Math.min(selectedMission.waypoints.length, uavState.legIndex + 1);
  const isFlying = uavState.status === "flying";
  const isPaused = uavState.status === "paused";
  const canStart = uavState.status === "idle" || uavState.status === "stopped" || uavState.status === "completed";

  return (
    <section className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5D9] pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#354B32]">{t.uavPanelTitle}</h2>
            <span className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2 py-0.5 text-[11px] font-medium text-[#737B45]">
              {t.uavStatusLabels[uavState.status]}
            </span>
          </div>
          <p className="text-xs text-[#77796E]">{t.uavPanelSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="font-medium text-[#77796E]">{t.uavSelectMission}:</span>
            <select
              value={selectedMission.id}
              disabled={isFlying || isPaused}
              onChange={(e) => onSelectMission(e.target.value)}
              className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2.5 py-1.5 text-xs text-[#292D27] disabled:opacity-60"
            >
              {missions.map((m) => (
                <option key={m.id} value={m.id}>
                  {locale === "ta" ? m.nameTa : m.name}
                </option>
              ))}
            </select>
          </label>

          {canStart && (
            <button
              type="button"
              onClick={onStart}
              className="rounded-md bg-[#354B32] px-3 py-1.5 font-semibold text-[#FFFFFF] hover:bg-[#2B3D28]"
            >
              {t.uavStartBtn}
            </button>
          )}
          {isFlying && (
            <button
              type="button"
              onClick={onPause}
              className="rounded-md border border-[#C28A35] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#C28A35] hover:bg-[#F4F1E8]"
            >
              {t.uavPauseBtn}
            </button>
          )}
          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="rounded-md bg-[#43805B] px-3 py-1.5 font-semibold text-[#FFFFFF] hover:bg-[#354B32]"
            >
              {t.uavResumeBtn}
            </button>
          )}
          {(isFlying || isPaused) && (
            <button
              type="button"
              onClick={onStop}
              className="rounded-md border border-[#B84D42] bg-[#FFFFFF] px-3 py-1.5 font-semibold text-[#B84D42] hover:bg-[#B84D42] hover:text-[#FFFFFF]"
            >
              {t.uavStopBtn}
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="rounded-md border border-[#D9D4C7] bg-[#F4F1E8] px-3 py-1.5 font-semibold text-[#292D27] hover:bg-[#E7E2D4]"
          >
            {t.uavResetBtn}
          </button>
        </div>
      </div>

      {/* Live Telemetry Grid */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 text-xs">
        <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
          <div className="text-[11px] text-[#77796E]">{t.uavTelemetryLabels.latLng}</div>
          <div className="mt-0.5 font-semibold text-[#292D27]">
            {uavState.position.lat.toFixed(4)}, {uavState.position.lng.toFixed(4)}
          </div>
        </div>
        <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
          <div className="text-[11px] text-[#77796E]">{t.uavTelemetryLabels.heading}</div>
          <div className="mt-0.5 font-semibold text-[#292D27]">{uavState.headingDeg}°</div>
        </div>
        <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
          <div className="text-[11px] text-[#77796E]">
            {t.uavTelemetryLabels.altitude} / {t.uavTelemetryLabels.speed}
          </div>
          <div className="mt-0.5 font-semibold text-[#292D27]">
            {uavState.altitudeM}m · {uavState.groundSpeedMs.toFixed(1)} m/s
          </div>
        </div>
        <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
          <div className="text-[11px] text-[#77796E]">{t.uavTelemetryLabels.battery}</div>
          <div className="mt-0.5 font-semibold text-[#354B32]">{uavState.batteryPct.toFixed(0)}%</div>
        </div>
        <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
          <div className="text-[11px] text-[#77796E]">
            {t.uavTelemetryLabels.travelled} / {t.uavTelemetryLabels.remaining}
          </div>
          <div className="mt-0.5 font-semibold text-[#292D27]">
            {uavState.distanceTravelledM}m / {uavState.distanceRemainingM}m
          </div>
        </div>
        <div className="rounded border border-[#E5E0D3] bg-[#F4F1E8]/60 p-2">
          <div className="text-[11px] text-[#77796E]">
            {t.uavTelemetryLabels.waypoint} · {t.uavTelemetryLabels.observations} ·{" "}
            {t.uavTelemetryLabels.elapsed}
          </div>
          <div className="mt-0.5 font-semibold text-[#292D27]">
            {activeWp}/{selectedMission.waypoints.length} · {uavState.observationCount} ·{" "}
            {formatDuration(uavState.elapsedSec)}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#77796E]">
        <span>
          Target:{" "}
          <strong className="text-[#292D27]">
            {locale === "ta" ? selectedMission.targetSummaryTa : selectedMission.targetSummary}
          </strong>
        </span>
        <span className="text-[#354B32] font-medium">{uavState.lastEventNote}</span>
      </div>
    </section>
  );
}
