export type LocalityName = "Velachery" | "Pallikaranai" | "Madipakkam";
export type SeverityLevel = "low" | "moderate" | "high" | "critical";
export type GnssConstellation =
  | "NavIC"
  | "NavIC+GPS"
  | "Multi-GNSS"
  | "INS-DeadReckoning";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface EvidenceProvenance {
  source_id: string;
  source_type:
    | "uav_optical"
    | "uav_thermal"
    | "ground_unit"
    | "citizen_report"
    | "gauge_telemetry"
    | "sar_satellite";
  captured_at: string;
  gnss_constellation: GnssConstellation;
  navic_lock: boolean;
  hdop: number;
  sensor_angle_deg: number;
  occlusion_factor: number;
  notes: string;
}

export interface GeographicUncertainty {
  cep_meters: number;
  dead_angle_index: number;
  confidence: number;
  uncertainty_polygon: GeoPoint[];
  ambiguity_reason: string;
}

export interface Observation {
  id: string;
  locality: LocalityName;
  title: string;
  title_ta: string;
  observation_type:
    | "surface_flooding"
    | "drain_overflow"
    | "road_obstruction"
    | "substation_risk"
    | "structural_damage"
    | "clear_corridor";
  location: GeoPoint;
  water_depth_cm: number;
  passability_estimate: "passable" | "caution" | "impassable" | "unknown";
  detection_label: string;
  severity: SeverityLevel;
  submission_timestamp: string | null;
  verification_status: "simulated" | "unverified" | "verified";
  human_review_status: "pending" | "approved" | "flagged";
  image_filename: string | null;
  uav_mission_id: string | null;
  is_simulated: boolean;
  uncertainty: GeographicUncertainty;
  provenance: EvidenceProvenance;
}

export interface Hazard {
  id: string;
  locality: LocalityName;
  hazard_type:
    | "flash_flood"
    | "substation_inundation"
    | "road_collapse"
    | "drain_overflow"
    | "marsh_breach";
  severity: SeverityLevel;
  title: string;
  title_ta: string;
  location: GeoPoint;
  radius_meters: number;
  confirmed: boolean;
  is_simulated: boolean;
  uncertainty: GeographicUncertainty;
  affected_road_ids: string[];
}

export interface RoadSegment {
  id: string;
  name: string;
  name_ta: string;
  locality: LocalityName;
  from_node: string;
  to_node: string;
  coordinates: GeoPoint[];
  length_m: number;
  status: "open" | "restricted" | "blocked" | "uncertain";
  flood_risk: number;
  uncertainty_score: number;
  is_critical_corridor: boolean;
  evidence_ref: string;
  simulated_closed: boolean;
  is_simulated: boolean;
}

export interface Community {
  id: string;
  name: string;
  name_ta: string;
  locality: LocalityName;
  category: "shelter" | "clinic" | "residential_ward" | "pump_station" | "staging_hub";
  location: GeoPoint;
  population_at_risk: number;
  vulnerability_index: number;
  nearest_node: string;
  isolation_risk: number;
  access_status: "reachable" | "degraded" | "cut_off" | "uncertain";
  nearest_hospital_or_shelter: string | null;
  distance_to_hub_m: number | null;
  shortest_path_nodes: string[];
  primary_route_coords: GeoPoint[];
  alternative_route_coords: GeoPoint[];
}

export interface BlindSpot {
  id: string;
  locality: LocalityName;
  category:
    | "no_recent_obs"
    | "stale_obs"
    | "conflicting_reports"
    | "high_sev_low_conf"
    | "incomplete_community_access"
    | "insufficient_uav_coverage";
  title: string;
  title_ta: string;
  location: GeoPoint;
  radius_meters: number;
  reason: string;
  reason_ta: string;
  evidence_age_hours: number;
  potential_severity: SeverityLevel;
  confidence: number;
  recommended_action: string;
  recommended_action_ta: string;
  related_road_id: string | null;
  resolved: boolean;
  is_simulated: boolean;
}

export interface PriorityScoreComponents {
  hazard_severity: number;
  community_impact: number;
  accessibility_loss: number;
  evidence_uncertainty: number;
  evidence_age: number;
}

export interface CommunityPriority {
  community_id: string;
  community_name: string;
  community_name_ta: string;
  locality: LocalityName;
  overall_score: number;
  components: PriorityScoreComponents;
  category: SeverityLevel;
  supporting_evidence: string[];
  explanation: string;
  explanation_ta: string;
}

export interface NboScoreComponents {
  uncertainty: number;
  severity: number;
  isolation_impact: number;
  evidence_staleness: number;
  coverage_gap: number;
}

export interface NboWeights {
  w1_uncertainty: number;
  w2_severity: number;
  w3_isolation: number;
  w4_staleness: number;
  w5_coverage_gap: number;
}

export interface ObservationRecommendation {
  id: string;
  rank: number;
  target_name: string;
  target_name_ta: string;
  locality: LocalityName;
  target_location: GeoPoint;
  target_road_id: string | null;
  lenslock_score: number;
  score_components: NboScoreComponents;
  expected_uncertainty_reduction: number;
  communities_impacted: number;
  related_hazard: string;
  recommended_asset: "uav_recon" | "navic_ground_scout" | "amphibious_unit";
  recommended_action: string;
  recommended_action_ta: string;
  rationale: string;
  rationale_ta: string;
}

export interface WetlandZone {
  id: string;
  name: string;
  name_ta: string;
  is_flood_zone: false;
  note: string;
  coordinates: GeoPoint[];
}

export interface UavCoverageZone {
  id: string;
  name: string;
  source_id: string;
  captured_at: string;
  is_live_uav: boolean;
  coordinates: GeoPoint[];
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  event_type:
    | "uav_started"
    | "uav_waypoint"
    | "uav_completed"
    | "uav_stopped"
    | "observation_submitted"
    | "observation_verified"
    | "road_closed"
    | "road_restored"
    | "weights_changed"
    | "nbo_reranked"
    | "blind_spot_resolved"
    | "demo_reset";
  description: string;
  description_ta: string;
  locality: string;
  ref_id: string | null;
}

export interface GnssPositionStatus {
  position_acquired: boolean;
  navic_capable_receiver: boolean;
  navic_signals_observed: boolean;
  acquisition_method:
    | "manual_entry"
    | "browser_geolocation"
    | "navic_hardware"
    | "simulated_fixture";
  lat: number | null;
  lng: number | null;
  accuracy_meters: number | null;
  constellation_note: string;
}

export interface AnalysisResult {
  analysis_id: string;
  generated_at: string;
  pilot_region: string;
  gnss_mode: string;
  network_connectivity_index: number;
  mean_uncertainty_index: number;
  critical_hazard_count: number;
  isolated_community_count: number;
  observations: Observation[];
  hazards: Hazard[];
  road_segments: RoadSegment[];
  communities: Community[];
  blind_spots: BlindSpot[];
  community_priorities: CommunityPriority[];
  recommendations: ObservationRecommendation[];
  wetland_zones: WetlandZone[];
  uav_coverage_zones: UavCoverageZone[];
  nbo_weights: NboWeights;
  change_summary: string[];
  activity_events: ActivityEvent[];
  ai_situation_brief: string;
  ai_brief_mode: "gemini_live" | "simulated_fallback";
}

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  pilot_region: string;
  gnss_primary: string;
  gemini_configured: boolean;
  timestamp: string;
}

export interface AnalysisRequest {
  locality_filter?: LocalityName | null;
  max_recommendations?: number;
  include_ai_brief?: boolean;
  locale?: "en" | "ta";
  nbo_weights?: NboWeights;
}

export interface ObservationCreateRequest {
  locality: LocalityName;
  title: string;
  observation_type:
    | "surface_flooding"
    | "drain_overflow"
    | "road_obstruction"
    | "substation_risk"
    | "structural_damage"
    | "clear_corridor";
  lat: number;
  lng: number;
  observation_timestamp: string;
  source_type:
    | "uav_optical"
    | "uav_thermal"
    | "ground_unit"
    | "citizen_report"
    | "gauge_telemetry"
    | "sar_satellite";
  uncertainty_radius_m: number;
  water_depth_cm: number;
  severity: SeverityLevel;
  notes: string;
  image_filename?: string | null;
  image_base64?: string | null;
  uav_mission_id?: string | null;
  gnss_constellation: GnssConstellation;
  navic_lock: boolean;
}

export interface AiBriefResponse {
  brief: string;
  model: string;
  mode: "gemini_live" | "simulated_fallback";
  generated_at: string;
}
