import type {
  ActivityEvent,
  AiBriefResponse,
  AnalysisRequest,
  AnalysisResult,
  GeoPoint,
  GnssPositionStatus,
  HealthResponse,
  LocalityName,
  Observation,
  ObservationCreateRequest,
  RoadSegment,
  UavCoverageZone,
} from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health");
}

export function runAnalysis(payload: AnalysisRequest): Promise<AnalysisResult> {
  return requestJson<AnalysisResult>("/analysis/run", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitObservation(payload: ObservationCreateRequest): Promise<Observation> {
  return requestJson<Observation>("/observations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function verifyObservation(
  obsId: string,
  verification_status: "simulated" | "unverified" | "verified",
  human_review_status: "pending" | "approved" | "flagged",
): Promise<Observation> {
  return requestJson<Observation>(`/observations/${obsId}/verify`, {
    method: "PATCH",
    body: JSON.stringify({ verification_status, human_review_status }),
  });
}

export function upsertUavFootprint(
  mission_id: string,
  zone_name: string,
  coordinates: GeoPoint[],
): Promise<UavCoverageZone> {
  return requestJson<UavCoverageZone>("/uav/footprint", {
    method: "POST",
    body: JSON.stringify({ mission_id, zone_name, coordinates }),
  });
}

export function recordActivityEvent(payload: {
  event_type: ActivityEvent["event_type"];
  description: string;
  description_ta: string;
  locality: string;
  ref_id?: string | null;
}): Promise<ActivityEvent> {
  return requestJson<ActivityEvent>("/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function closeRoad(roadId: string): Promise<RoadSegment> {
  return requestJson<RoadSegment>("/network/close-road", {
    method: "POST",
    body: JSON.stringify({ road_id: roadId }),
  });
}

export function restoreRoad(roadId: string): Promise<RoadSegment> {
  return requestJson<RoadSegment>("/network/restore-road", {
    method: "POST",
    body: JSON.stringify({ road_id: roadId }),
  });
}

export function fetchPositioningStatus(): Promise<GnssPositionStatus> {
  return requestJson<GnssPositionStatus>("/positioning/status");
}

export function updatePositioningStatus(payload: {
  acquisition_method:
    | "manual_entry"
    | "browser_geolocation"
    | "navic_hardware"
    | "simulated_fixture";
  lat?: number | null;
  lng?: number | null;
  accuracy_meters?: number | null;
  navic_capable_receiver?: boolean;
  navic_signals_observed?: boolean;
}): Promise<GnssPositionStatus> {
  return requestJson<GnssPositionStatus>("/positioning/status", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resetDemoState(): Promise<AnalysisResult> {
  return requestJson<AnalysisResult>("/demo/reset", { method: "POST" });
}

export function fetchAiBrief(
  localityFilter: LocalityName | null,
  locale: "en" | "ta",
): Promise<AiBriefResponse> {
  return requestJson<AiBriefResponse>("/ai/brief", {
    method: "POST",
    body: JSON.stringify({ locality_filter: localityFilter, locale }),
  });
}
