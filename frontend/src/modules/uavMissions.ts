import type { GeoPoint, LocalityName, ObservationCreateRequest, SeverityLevel } from "../services/types";

export interface UavWaypoint {
  index: number;
  name: string;
  nameTa: string;
  locality: LocalityName;
  coords: GeoPoint;
  observationType: ObservationCreateRequest["observation_type"];
  eventLabel: string;
  eventLabelTa: string;
  waterDepthCm: number;
  severity: SeverityLevel;
  uncertaintyRadiusM: number;
  notes: string;
}

export interface UavMissionDefinition {
  id: string;
  name: string;
  nameTa: string;
  locality: LocalityName;
  targetSummary: string;
  targetSummaryTa: string;
  waypoints: UavWaypoint[];
}

export interface UavSimState {
  missionId: string;
  status: "idle" | "flying" | "paused" | "completed" | "stopped";
  legIndex: number;
  legProgress: number;
  position: GeoPoint;
  headingDeg: number;
  altitudeM: number;
  groundSpeedMs: number;
  batteryPct: number;
  distanceTravelledM: number;
  distanceRemainingM: number;
  elapsedSec: number;
  observationCount: number;
  trail: GeoPoint[];
  visitedWaypointIndices: number[];
  footprintPolygon: GeoPoint[];
  lastEventNote: string;
}

export const UAV_MISSIONS: UavMissionDefinition[] = [
  {
    id: "MIS-PAL-01",
    name: "Pallikaranai Marsh Causeway Inspection",
    nameTa: "பள்ளிக்கரணை சதுப்புநிலத் தரைப்பால ஆய்வு",
    locality: "Pallikaranai",
    targetSummary: "200ft Radial Causeway & Ward 188 Ingress",
    targetSummaryTa: "200 அடி ரேடியல் தரைப்பாலம் & வார்டு 188 அணுகல்",
    waypoints: [
      {
        index: 0,
        name: "WP1 · Pallikaranai North Junction",
        nameTa: "புள்ளி 1 · பள்ளிக்கரணை வடக்கு சந்திப்பு",
        locality: "Pallikaranai",
        coords: { lat: 12.9554, lng: 80.2122 },
        observationType: "clear_corridor",
        eventLabel: "Road corridor inspection",
        eventLabelTa: "சாலைப் பாதை ஆய்வு",
        waterDepthCm: 14,
        severity: "low",
        uncertaintyRadiusM: 9,
        notes: "SIMULATED UAV WP1: North approach shoulder clear.",
      },
      {
        index: 1,
        name: "WP2 · 200ft Radial Mid-Span",
        nameTa: "புள்ளி 2 · 200 அடி ரேடியல் நடுப்பகுதி",
        locality: "Pallikaranai",
        coords: { lat: 12.9518, lng: 80.2130 },
        observationType: "surface_flooding",
        eventLabel: "Potential flood indicator",
        eventLabelTa: "சாத்தியமான வெள்ள அறிகுறி",
        waterDepthCm: 36,
        severity: "moderate",
        uncertaintyRadiusM: 12,
        notes: "SIMULATED UAV WP2: Shallow curb pooling observed.",
      },
      {
        index: 2,
        name: "WP3 · Causeway Dead-Angle Sector",
        nameTa: "புள்ளி 3 · தரைப்பால குருட்டுக்கோண பகுதி",
        locality: "Pallikaranai",
        coords: { lat: 12.9482, lng: 80.2138 },
        observationType: "clear_corridor",
        eventLabel: "Coverage gap resolved",
        eventLabelTa: "தகவல் இடைவெளி நிரப்பப்பட்டது",
        waterDepthCm: 18,
        severity: "low",
        uncertaintyRadiusM: 7,
        notes: "SIMULATED UAV WP3: Nadir pass resolves blind spot on causeway.",
      },
      {
        index: 3,
        name: "WP4 · Ward 188 – Kamakshi Link",
        nameTa: "புள்ளி 4 · வார்டு 188 – காமாக்ஷி இணைப்பு",
        locality: "Pallikaranai",
        coords: { lat: 12.9435, lng: 80.2156 },
        observationType: "clear_corridor",
        eventLabel: "Community access verification",
        eventLabelTa: "சமூக அணுகல் உறுதிப்படுத்தல்",
        waterDepthCm: 15,
        severity: "low",
        uncertaintyRadiusM: 8,
        notes: "SIMULATED UAV WP4: Hospital ingress lane verified passable.",
      },
    ],
  },
  {
    id: "MIS-VEL-MAD-02",
    name: "Velachery–Madipakkam Connectivity Survey",
    nameTa: "வேளச்சேரி–மடிப்பாக்கம் இணைப்பு ஆய்வு",
    locality: "Velachery",
    targetSummary: "Vijayanagar – Kaiveli – Madipakkam Lake Bund",
    targetSummaryTa: "விஜயநகர் – கைவேலி – மடிப்பாக்கம் ஏரிக்கரை",
    waypoints: [
      {
        index: 0,
        name: "WP1 · Vijayanagar Terminus",
        nameTa: "புள்ளி 1 · விஜயநகர் முனையம்",
        locality: "Velachery",
        coords: { lat: 12.9815, lng: 80.2180 },
        observationType: "clear_corridor",
        eventLabel: "Road corridor inspection",
        eventLabelTa: "சாலைப் பாதை ஆய்வு",
        waterDepthCm: 12,
        severity: "low",
        uncertaintyRadiusM: 8,
        notes: "SIMULATED UAV WP1: Vijayanagar arterial clear.",
      },
      {
        index: 1,
        name: "WP2 · Kaiveli Flyover Ramp",
        nameTa: "புள்ளி 2 · கைவேலி மேம்பாலம்",
        locality: "Velachery",
        coords: { lat: 12.9754, lng: 80.2196 },
        observationType: "surface_flooding",
        eventLabel: "Potential flood indicator",
        eventLabelTa: "சாத்தியமான வெள்ள அறிகுறி",
        waterDepthCm: 42,
        severity: "moderate",
        uncertaintyRadiusM: 11,
        notes: "SIMULATED UAV WP2: Eastern ramp runoff measured.",
      },
      {
        index: 2,
        name: "WP3 · Madipakkam Lake North Bund",
        nameTa: "புள்ளி 3 · மடிப்பாக்கம் ஏரி வடக்குக் கரை",
        locality: "Madipakkam",
        coords: { lat: 12.9668, lng: 80.2065 },
        observationType: "clear_corridor",
        eventLabel: "Coverage gap resolved",
        eventLabelTa: "தகவல் இடைவெளி நிரப்பப்பட்டது",
        waterDepthCm: 20,
        severity: "low",
        uncertaintyRadiusM: 7,
        notes: "SIMULATED UAV WP3: Tie-breaker nadir check resolves citizen vs gauge conflict.",
      },
      {
        index: 3,
        name: "WP4 · Madipakkam Koot Road",
        nameTa: "புள்ளி 4 · மடிப்பாக்கம் கூட் ரோடு",
        locality: "Madipakkam",
        coords: { lat: 12.9635, lng: 80.2014 },
        observationType: "clear_corridor",
        eventLabel: "Community access verification",
        eventLabelTa: "சமூக அணுகல் உறுதிப்படுத்தல்",
        waterDepthCm: 10,
        severity: "low",
        uncertaintyRadiusM: 7,
        notes: "SIMULATED UAV WP4: Koot Road evacuation spine confirmed open.",
      },
    ],
  },
];

export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function bearingDegrees(a: GeoPoint, b: GeoPoint): number {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}

export function totalMissionDistanceM(mission: UavMissionDefinition): number {
  let total = 0;
  for (let i = 0; i < mission.waypoints.length - 1; i++) {
    total += haversineMeters(mission.waypoints[i].coords, mission.waypoints[i + 1].coords);
  }
  return Math.round(total);
}

export function buildFootprintBox(center: GeoPoint, halfSpanDeg = 0.0018): GeoPoint[] {
  return [
    { lat: center.lat + halfSpanDeg, lng: center.lng - halfSpanDeg },
    { lat: center.lat + halfSpanDeg, lng: center.lng + halfSpanDeg },
    { lat: center.lat - halfSpanDeg, lng: center.lng + halfSpanDeg },
    { lat: center.lat - halfSpanDeg, lng: center.lng - halfSpanDeg },
  ];
}

export function createInitialUavState(mission: UavMissionDefinition): UavSimState {
  const start = mission.waypoints[0].coords;
  const next = mission.waypoints[1]?.coords ?? start;
  const totalDist = totalMissionDistanceM(mission);
  return {
    missionId: mission.id,
    status: "idle",
    legIndex: 0,
    legProgress: 0,
    position: start,
    headingDeg: bearingDegrees(start, next),
    altitudeM: 82,
    groundSpeedMs: 0,
    batteryPct: 98,
    distanceTravelledM: 0,
    distanceRemainingM: totalDist,
    elapsedSec: 0,
    observationCount: 0,
    trail: [start],
    visitedWaypointIndices: [],
    footprintPolygon: buildFootprintBox(start),
    lastEventNote: "Ready to launch simulated UAV mission",
  };
}
