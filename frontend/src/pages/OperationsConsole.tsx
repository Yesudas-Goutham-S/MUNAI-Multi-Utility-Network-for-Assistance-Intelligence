import { useCallback, useEffect, useRef, useState } from "react";

import { IntelligenceSidebar } from "../components/IntelligenceSidebar";
import { LeftTaskbar, type WorkspaceView } from "../components/LeftTaskbar";
import {
  DEFAULT_LAYER_VISIBILITY,
  MapViewport,
  type MapFocusRequest,
  type MapLayerVisibility,
  type SelectedMapFeature,
} from "../components/MapViewport";
import { MetricsStrip } from "../components/MetricsStrip";
import { SecondaryWorkspace } from "../components/SecondaryWorkspace";
import { TopBar } from "../components/TopBar";
import { translations, type Locale } from "../i18n/translations";
import {
  bearingDegrees,
  buildFootprintBox,
  createInitialUavState,
  haversineMeters,
  totalMissionDistanceM,
  UAV_MISSIONS,
  type UavSimState,
} from "../modules/uavMissions";
import {
  closeRoad,
  fetchHealth,
  fetchPositioningStatus,
  recordActivityEvent,
  resetDemoState,
  restoreRoad,
  runAnalysis,
  submitObservation,
  updatePositioningStatus,
  upsertUavFootprint,
  verifyObservation,
} from "../services/api";
import type {
  AnalysisResult,
  GnssPositionStatus,
  HealthResponse,
  LocalityName,
  NboWeights,
  ObservationCreateRequest,
} from "../services/types";

const DEFAULT_WEIGHTS: NboWeights = {
  w1_uncertainty: 0.28,
  w2_severity: 0.22,
  w3_isolation: 0.24,
  w4_staleness: 0.14,
  w5_coverage_gap: 0.12,
};

const WEIGHTS_STORAGE_KEY = "munai_nbo_weights_session";

function loadSessionWeights(): NboWeights {
  try {
    const raw = sessionStorage.getItem(WEIGHTS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as NboWeights;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_WEIGHTS;
}

export function OperationsConsole() {
  const [locale, setLocale] = useState<Locale>("en");
  const [locality, setLocality] = useState<LocalityName | null>(null);
  const [activeView, setActiveView] = useState<WorkspaceView>("overview");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [positioning, setPositioning] = useState<GnssPositionStatus | null>(null);
  const [weights, setWeights] = useState<NboWeights>(loadSessionWeights);
  const [layers, setLayers] = useState<MapLayerVisibility>(DEFAULT_LAYER_VISIBILITY);
  const [selectedFeature, setSelectedFeature] = useState<SelectedMapFeature | null>(null);
  const [focusRequest, setFocusRequest] = useState<MapFocusRequest | null>(null);
  const [loading, setLoading] = useState(false);

  const [selectedMissionId, setSelectedMissionId] = useState<string>(UAV_MISSIONS[0].id);
  const selectedMission =
    UAV_MISSIONS.find((m) => m.id === selectedMissionId) ?? UAV_MISSIONS[0];
  const [uavState, setUavState] = useState<UavSimState>(() =>
    createInitialUavState(UAV_MISSIONS[0]),
  );

  const triggeredWaypointsRef = useRef<Set<number>>(new Set());
  const completionLoggedRef = useRef(false);

  const t = translations[locale];

  const loadAnalysis = useCallback(
    async (
      selectedLocality: LocalityName | null,
      currentLocale: Locale,
      activeWeights: NboWeights,
    ) => {
      setLoading(true);
      setApiError(null);
      try {
        const result = await runAnalysis({
          locality_filter: selectedLocality,
          max_recommendations: 3,
          include_ai_brief: true,
          locale: currentLocale,
          nbo_weights: activeWeights,
        });
        setAnalysis(result);
      } catch (err) {
        console.error("MUNAI analysis error:", err);
        setApiError(t.errorBanner);
      } finally {
        setLoading(false);
      }
    },
    [t.errorBanner],
  );

  useEffect(() => {
    fetchHealth()
      .then((res) => {
        setHealth(res);
        setHealthError(false);
      })
      .catch(() => setHealthError(true));
    fetchPositioningStatus().then(setPositioning).catch(console.error);
  }, []);

  useEffect(() => {
    void loadAnalysis(locality, locale, weights);
  }, [locality, locale, weights, loadAnalysis]);

  const triggerWaypointEvent = useCallback(
    async (wpIndex: number) => {
      const wp = selectedMission.waypoints[wpIndex];
      if (!wp) return;

      try {
        await submitObservation({
          locality: wp.locality,
          title: `Simulated UAV: ${wp.eventLabel} (${wp.name})`,
          observation_type: wp.observationType,
          lat: wp.coords.lat,
          lng: wp.coords.lng,
          observation_timestamp: new Date().toISOString(),
          source_type: "uav_optical",
          uncertainty_radius_m: wp.uncertaintyRadiusM,
          water_depth_cm: wp.waterDepthCm,
          severity: wp.severity,
          notes: wp.notes,
          uav_mission_id: selectedMission.id,
          gnss_constellation: "NavIC+GPS",
          navic_lock: true,
        });

        await upsertUavFootprint(
          selectedMission.id,
          `Live UAV Sweep (${selectedMission.name})`,
          buildFootprintBox(wp.coords, 0.0025),
        );

        await loadAnalysis(locality, locale, weights);
      } catch (err) {
        console.error("UAV waypoint observation failed:", err);
      }
    },
    [selectedMission, locality, locale, weights, loadAnalysis],
  );

  useEffect(() => {
    if (uavState.status !== "flying") return;

    const totalDist = totalMissionDistanceM(selectedMission);
    const interval = setInterval(() => {
      setUavState((prev) => {
        if (prev.status !== "flying") return prev;
        const wps = selectedMission.waypoints;
        if (prev.legIndex >= wps.length - 1) return prev;

        const from = wps[prev.legIndex].coords;
        const to = wps[prev.legIndex + 1].coords;
        const stepProgress = prev.legProgress + 0.055;

        if (!triggeredWaypointsRef.current.has(0)) {
          triggeredWaypointsRef.current.add(0);
          void triggerWaypointEvent(0);
        }

        if (stepProgress >= 1) {
          const nextWpIdx = prev.legIndex + 1;
          const arrivedPos = to;
          if (!triggeredWaypointsRef.current.has(nextWpIdx)) {
            triggeredWaypointsRef.current.add(nextWpIdx);
            void triggerWaypointEvent(nextWpIdx);
          }

          const newVisited = Array.from(new Set([...prev.visitedWaypointIndices, 0, nextWpIdx]));
          const travelledSoFar = wps
            .slice(0, nextWpIdx)
            .reduce((acc, w, idx) => acc + haversineMeters(w.coords, wps[idx + 1].coords), 0);

          const isComplete = nextWpIdx >= wps.length - 1;
          if (isComplete && !completionLoggedRef.current) {
            completionLoggedRef.current = true;
            void recordActivityEvent({
              event_type: "uav_completed",
              description: `Completed ${selectedMission.name} (${newVisited.length} simulated observations).`,
              description_ta: `${selectedMission.nameTa} முடிந்தது (${newVisited.length} மாதிரி ஆய்வுகள்).`,
              locality: selectedMission.locality,
              ref_id: selectedMission.id,
            }).then(() => loadAnalysis(locality, locale, weights));
          }

          return {
            ...prev,
            status: isComplete ? "completed" : "flying",
            legIndex: nextWpIdx,
            legProgress: isComplete ? 1 : 0,
            position: arrivedPos,
            headingDeg: isComplete
              ? prev.headingDeg
              : bearingDegrees(arrivedPos, wps[nextWpIdx + 1].coords),
            groundSpeedMs: isComplete ? 0 : 14.2,
            batteryPct: Math.max(15, prev.batteryPct - 1.2),
            distanceTravelledM: Math.round(travelledSoFar),
            distanceRemainingM: Math.max(0, Math.round(totalDist - travelledSoFar)),
            elapsedSec: prev.elapsedSec + 0.12,
            observationCount: newVisited.length,
            trail: [...prev.trail, arrivedPos],
            visitedWaypointIndices: newVisited,
            footprintPolygon: buildFootprintBox(arrivedPos),
            lastEventNote: isComplete
              ? `Mission completed: ${wps[nextWpIdx].eventLabel}`
              : `Reached ${wps[nextWpIdx].name}: ${wps[nextWpIdx].eventLabel}`,
          };
        }

        const lat = from.lat + (to.lat - from.lat) * stepProgress;
        const lng = from.lng + (to.lng - from.lng) * stepProgress;
        const nextPos = { lat, lng };
        const travelledPrior = wps
          .slice(0, prev.legIndex)
          .reduce((acc, w, idx) => acc + haversineMeters(w.coords, wps[idx + 1].coords), 0);
        const legDist = haversineMeters(from, to);
        const currentTravelled = Math.round(travelledPrior + legDist * stepProgress);

        return {
          ...prev,
          legProgress: stepProgress,
          position: nextPos,
          headingDeg: bearingDegrees(from, to),
          altitudeM: 82,
          groundSpeedMs: 14.2,
          batteryPct: Math.max(15, prev.batteryPct - 0.15),
          distanceTravelledM: currentTravelled,
          distanceRemainingM: Math.max(0, totalDist - currentTravelled),
          elapsedSec: prev.elapsedSec + 0.12,
          trail: [...prev.trail, nextPos],
          footprintPolygon: buildFootprintBox(nextPos),
        };
      });
    }, 120);

    return () => clearInterval(interval);
  }, [uavState.status, selectedMission, triggerWaypointEvent, locality, locale, weights, loadAnalysis]);

  const handleSelectMission = (missionId: string) => {
    const mission = UAV_MISSIONS.find((m) => m.id === missionId) ?? UAV_MISSIONS[0];
    setSelectedMissionId(mission.id);
    triggeredWaypointsRef.current = new Set();
    completionLoggedRef.current = false;
    setUavState(createInitialUavState(mission));
  };

  const handleUavStart = () => {
    triggeredWaypointsRef.current = new Set();
    completionLoggedRef.current = false;
    const fresh = createInitialUavState(selectedMission);
    setUavState({
      ...fresh,
      status: "flying",
      groundSpeedMs: 14.2,
      lastEventNote: `Launched ${selectedMission.name}`,
    });
    void recordActivityEvent({
      event_type: "uav_started",
      description: `Started simulated UAV mission: ${selectedMission.name}.`,
      description_ta: `மாதிரி UAV பணி தொடங்கியது: ${selectedMission.nameTa}.`,
      locality: selectedMission.locality,
      ref_id: selectedMission.id,
    });
  };

  const handleUavPause = () =>
    setUavState((prev) => ({
      ...prev,
      status: "paused",
      groundSpeedMs: 0,
      lastEventNote: "Mission paused by operator",
    }));

  const handleUavResume = () =>
    setUavState((prev) => ({
      ...prev,
      status: "flying",
      groundSpeedMs: 14.2,
      lastEventNote: "Mission resumed",
    }));

  const handleUavStop = () => {
    setUavState((prev) => ({
      ...prev,
      status: "stopped",
      groundSpeedMs: 0,
      lastEventNote: "Mission stopped by operator",
    }));
    void recordActivityEvent({
      event_type: "uav_stopped",
      description: `Stopped UAV mission ${selectedMission.id}.`,
      description_ta: `UAV பணி ${selectedMission.id} நிறுத்தப்பட்டது.`,
      locality: selectedMission.locality,
      ref_id: selectedMission.id,
    }).then(() => loadAnalysis(locality, locale, weights));
  };

  const handleUavReset = () => {
    triggeredWaypointsRef.current = new Set();
    completionLoggedRef.current = false;
    setUavState(createInitialUavState(selectedMission));
  };

  const handleChangeWeights = (next: NboWeights, changedLabel?: string) => {
    setWeights(next);
    if (changedLabel) {
      void recordActivityEvent({
        event_type: "weights_changed",
        description: `Adjusted NBO weights (${changedLabel}).`,
        description_ta: `NBO எடைகள் மாற்றப்பட்டன (${changedLabel}).`,
        locality: locality ?? "Pilot Region",
        ref_id: "NBO-WEIGHTS",
      });
    }
  };

  const handleResetWeights = () => {
    sessionStorage.removeItem(WEIGHTS_STORAGE_KEY);
    handleChangeWeights(DEFAULT_WEIGHTS, "Reset to defaults");
  };

  const handleSaveWeights = () => {
    sessionStorage.setItem(WEIGHTS_STORAGE_KEY, JSON.stringify(weights));
  };

  const handleSubmitObservation = async (payload: ObservationCreateRequest) => {
    await submitObservation(payload);
    await loadAnalysis(locality, locale, weights);
  };

  const handleVerifyObservation = async (
    obsId: string,
    verification: "verified" | "unverified",
    review: "approved" | "flagged",
  ) => {
    await verifyObservation(obsId, verification, review);
    await loadAnalysis(locality, locale, weights);
  };

  const handleCloseRoad = async (roadId: string) => {
    await closeRoad(roadId);
    await loadAnalysis(locality, locale, weights);
  };

  const handleRestoreRoad = async (roadId: string) => {
    await restoreRoad(roadId);
    await loadAnalysis(locality, locale, weights);
  };

  const handleUpdatePositioning = async (payload: {
    acquisition_method: "manual_entry" | "browser_geolocation" | "navic_hardware" | "simulated_fixture";
    lat?: number | null;
    lng?: number | null;
    accuracy_meters?: number | null;
    navic_capable_receiver?: boolean;
    navic_signals_observed?: boolean;
  }) => {
    const next = await updatePositioningStatus(payload);
    setPositioning(next);
  };

  const handleDemoReset = async () => {
    setLoading(true);
    try {
      sessionStorage.removeItem(WEIGHTS_STORAGE_KEY);
      setWeights(DEFAULT_WEIGHTS);
      setLocality(null);
      setLayers(DEFAULT_LAYER_VISIBILITY);
      setSelectedFeature(null);
      setActiveView("overview");
      setFocusRequest({ overview: true, nonce: Date.now() });
      handleUavReset();
      const resetRes = await resetDemoState();
      setAnalysis(resetRes);
      const pos = await fetchPositioningStatus();
      setPositioning(pos);
    } finally {
      setLoading(false);
    }
  };

  const handleFocusLocation = (lat: number, lng: number, zoom = 15) => {
    setActiveView("overview");
    setFocusRequest({ lat, lng, zoom, nonce: Date.now() });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1E8] text-[#292D27]">
      <TopBar
        t={t}
        locale={locale}
        onToggleLocale={setLocale}
        locality={locality}
        onSelectLocality={setLocality}
        health={health}
        healthError={healthError}
        loading={loading}
        onDemoReset={() => void handleDemoReset()}
      />

      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
        <LeftTaskbar
          t={t}
          activeView={activeView}
          onSelectView={setActiveView}
          counts={{
            observations: analysis?.observations.length ?? 0,
            roads: analysis?.road_segments.length ?? 0,
            blindSpots: analysis?.blind_spots.length ?? 0,
          }}
          uavStatus={uavState.status}
        />

        <div className="flex flex-1 flex-col">
          {apiError && (
            <div className="px-4 pt-3">
              <div className="rounded border border-[#B84D42] bg-[#B84D42]/10 px-4 py-2 text-xs font-medium text-[#B84D42]">
                {apiError}
              </div>
            </div>
          )}

          <MetricsStrip t={t} analysis={analysis} />

          <main className="flex-1 p-4">
            {activeView === "overview" ? (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-8">
                  <MapViewport
                    t={t}
                    locale={locale}
                    locality={locality}
                    analysis={analysis}
                    layers={layers}
                    onToggleLayer={(key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                    onResetLayers={() => setLayers(DEFAULT_LAYER_VISIBILITY)}
                    uavMission={selectedMission}
                    uavState={uavState}
                    selectedFeature={selectedFeature}
                    onSelectFeature={setSelectedFeature}
                    focusRequest={focusRequest}
                    onFitOverview={() => setFocusRequest({ overview: true, nonce: Date.now() })}
                  />
                </div>

                <div className="lg:col-span-4">
                  <IntelligenceSidebar
                    t={t}
                    locale={locale}
                    analysis={analysis}
                    weights={weights}
                    onChangeWeights={handleChangeWeights}
                    onResetWeights={handleResetWeights}
                    onSaveWeights={handleSaveWeights}
                    selectedFeature={selectedFeature}
                    onSelectFeature={setSelectedFeature}
                    onFocusLocation={handleFocusLocation}
                    onCloseRoad={handleCloseRoad}
                    onRestoreRoad={handleRestoreRoad}
                    uavMission={selectedMission}
                    uavState={uavState}
                  />
                </div>
              </div>
            ) : (
              analysis && (
                <SecondaryWorkspace
                  view={activeView}
                  t={t}
                  locale={locale}
                  analysis={analysis}
                  positioning={positioning}
                  uavMissions={UAV_MISSIONS}
                  selectedMission={selectedMission}
                  uavState={uavState}
                  onSelectMission={handleSelectMission}
                  onUavStart={handleUavStart}
                  onUavPause={handleUavPause}
                  onUavResume={handleUavResume}
                  onUavStop={handleUavStop}
                  onUavReset={handleUavReset}
                  onSubmitObservation={handleSubmitObservation}
                  onVerifyObservation={handleVerifyObservation}
                  onCloseRoad={handleCloseRoad}
                  onRestoreRoad={handleRestoreRoad}
                  onFocusRoad={(lat, lng) => handleFocusLocation(lat, lng, 15)}
                  onUpdatePositioning={handleUpdatePositioning}
                />
              )
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
