import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
  Circle,
  CircleMarker,
  GeoJSON,
  LayerGroup,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

import { LOCALITY_BOUNDS, PILOT_BOUNDS, PILOT_CENTER, PILOT_ZOOM } from "../data/pilotMeta";
import type { Locale, TranslationDictionary } from "../i18n/translations";
import { formatPct, roadStrokeColor } from "../modules/lenslock";
import type { UavMissionDefinition, UavSimState } from "../modules/uavMissions";
import type { AnalysisResult, LocalityName } from "../services/types";

export interface MapLayerVisibility {
  wetland: boolean;
  hazards: boolean;
  uncertainty: boolean;
  uav: boolean;
  roads: boolean;
  routes: boolean;
  communities: boolean;
  nbo: boolean;
}

export const DEFAULT_LAYER_VISIBILITY: MapLayerVisibility = {
  wetland: true,
  hazards: true,
  uncertainty: true,
  uav: true,
  roads: true,
  routes: true,
  communities: true,
  nbo: true,
};

export interface SelectedMapFeature {
  kind: "road" | "community" | "hazard" | "nbo" | "uav";
  id: string;
}

export interface MapFocusRequest {
  lat?: number;
  lng?: number;
  zoom?: number;
  overview?: boolean;
  nonce: number;
}

interface MapViewportProps {
  t: TranslationDictionary;
  locale: Locale;
  locality: LocalityName | null;
  analysis: AnalysisResult | null;
  layers: MapLayerVisibility;
  onToggleLayer: (key: keyof MapLayerVisibility) => void;
  onResetLayers: () => void;
  uavMission: UavMissionDefinition;
  uavState: UavSimState;
  selectedFeature: SelectedMapFeature | null;
  onSelectFeature: (feature: SelectedMapFeature | null) => void;
  focusRequest: MapFocusRequest | null;
  onFitOverview: () => void;
}

function MapController({
  locality,
  focusRequest,
}: {
  locality: LocalityName | null;
  focusRequest: MapFocusRequest | null;
}) {
  const map = useMap();

  // Reliable Leaflet container invalidation on mount & resize
  useEffect(() => {
    const container = map.getContainer();
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };

    const raf = requestAnimationFrame(invalidate);
    const timer = window.setTimeout(invalidate, 180);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(invalidate);
      observer.observe(container);
    }
    window.addEventListener("resize", invalidate);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      observer?.disconnect();
      window.removeEventListener("resize", invalidate);
    };
  }, [map]);

  // Fit initial pilot bounds or selected locality without recreating map
  useEffect(() => {
    if (locality && LOCALITY_BOUNDS[locality]) {
      const { center, zoom } = LOCALITY_BOUNDS[locality];
      map.setView(center, zoom, { animate: true });
    } else {
      map.fitBounds(PILOT_BOUNDS, { padding: [24, 24], animate: true });
    }
  }, [locality, map]);

  // Handle explicit zoom-to-feature or overview button
  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.overview) {
      map.fitBounds(PILOT_BOUNDS, { padding: [24, 24], animate: true });
    } else if (focusRequest.lat !== undefined && focusRequest.lng !== undefined) {
      map.setView([focusRequest.lat, focusRequest.lng], focusRequest.zoom ?? 15, { animate: true });
    }
  }, [focusRequest, map]);

  return null;
}

function createUavIcon(headingDeg: number): L.DivIcon {
  return L.divIcon({
    className: "munai-uav-icon",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="transform: rotate(${headingDeg}deg); width:28px; height:28px; display:flex; align-items:center; justify-content:center;">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="#354B32" stroke="#FFFFFF" stroke-width="1.5">
        <path d="M12 2L15 10L22 13L15 15L12 22L9 15L2 13L9 10Z" />
      </svg>
    </div>`,
  });
}

export function MapViewport({
  t,
  locale,
  locality,
  analysis,
  layers,
  onToggleLayer,
  onResetLayers,
  uavMission,
  uavState,
  selectedFeature,
  onSelectFeature,
  focusRequest,
  onFitOverview,
}: MapViewportProps) {
  const [tilesLoading, setTilesLoading] = useState(true);
  const [tileError, setTileError] = useState(false);

  const uavIcon = useMemo(() => createUavIcon(uavState.headingDeg), [uavState.headingDeg]);
  const anyLayerVisible = Object.values(layers).some(Boolean);

  // Build actual GeoJSON FeatureCollection for Pallikaranai Wetland
  const wetlandGeoJson = useMemo(() => {
    if (!analysis?.wetland_zones.length) return null;
    return {
      type: "FeatureCollection" as const,
      features: analysis.wetland_zones.map((wz) => ({
        type: "Feature" as const,
        properties: {
          id: wz.id,
          name: locale === "ta" ? wz.name_ta : wz.name,
          note: wz.note,
        },
        geometry: {
          type: "Polygon" as const,
          coordinates: [[...wz.coordinates.map((p) => [p.lng, p.lat]), [wz.coordinates[0].lng, wz.coordinates[0].lat]]],
        },
      })),
    };
  }, [analysis?.wetland_zones, locale]);

  return (
    <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] p-3">
      {/* Compact Map Header & Layer Bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#292D27]">{t.mapTitle}</h2>
          <p className="text-xs text-[#77796E]">{t.mapSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={onFitOverview}
            className="rounded border border-[#354B32] bg-[#FFFFFF] px-2 py-0.5 font-medium text-[#354B32] hover:bg-[#F4F1E8]"
          >
            {t.fitPilotOverviewBtn}
          </button>
          {(Object.keys(layers) as (keyof MapLayerVisibility)[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={layers[key]}
              onClick={() => onToggleLayer(key)}
              className={`rounded border px-2 py-0.5 font-medium transition-colors ${
                layers[key]
                  ? "border-[#354B32] bg-[#354B32] text-[#FFFFFF]"
                  : "border-[#D9D4C7] bg-[#F4F1E8] text-[#77796E]"
              }`}
            >
              {t.layerLabels[key]}
            </button>
          ))}
          <button
            type="button"
            onClick={onResetLayers}
            className="rounded border border-[#737B45] bg-[#FFFFFF] px-2 py-0.5 font-medium text-[#737B45] hover:bg-[#F4F1E8]"
          >
            {t.resetMapLayersBtn}
          </button>
        </div>
      </div>

      {/* Tile Loading / Error Banner */}
      {(tilesLoading || tileError) && (
        <div className="mb-2 flex items-center justify-between rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2.5 py-1 text-[11px] text-[#77796E]">
          <span>{tileError ? t.tilesError : t.tilesLoading}</span>
        </div>
      )}

      {/* Explicit Height Map Container (600px on desktop, responsive on smaller screens) */}
      <div className="relative h-[380px] w-full overflow-hidden rounded border border-[#DED9CC] sm:h-[460px] lg:h-[600px]">
        <MapContainer
          center={PILOT_CENTER}
          zoom={PILOT_ZOOM}
          style={{ height: "100%", width: "100%" }}
          zoomControl={true}
        >
          <MapController locality={locality} focusRequest={focusRequest} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              loading: () => setTilesLoading(true),
              load: () => {
                setTilesLoading(false);
                setTileError(false);
              },
              tileerror: () => {
                setTilesLoading(false);
                setTileError(true);
              },
            }}
          />

          {/* 1. Wetland GeoJSON Layer */}
          {layers.wetland && wetlandGeoJson && (
            <LayerGroup>
              <GeoJSON
                key={`wetland-${locale}-${analysis?.wetland_zones.length ?? 0}`}
                data={wetlandGeoJson}
                style={{
                  color: "#A8B49A",
                  weight: 2,
                  fillColor: "#A8B49A",
                  fillOpacity: 0.22,
                }}
                onEachFeature={(feature, layer) => {
                  const name = String(feature.properties?.name ?? "");
                  const note = String(feature.properties?.note ?? "");
                  layer.bindPopup(
                    `<div style="font-size:12px;"><strong>${name}</strong><br/><span style="color:#77796E;">${note}</span></div>`,
                  );
                }}
              />
            </LayerGroup>
          )}

          {/* 4. UAV Footprint & Flight Simulation Layer */}
          {layers.uav && (
            <LayerGroup>
              {analysis?.uav_coverage_zones.map((uav) => (
                <Polygon
                  key={uav.id}
                  positions={uav.coordinates.map((p) => [p.lat, p.lng])}
                  pathOptions={{
                    color: uav.is_live_uav ? "#43805B" : "#737B45",
                    weight: uav.is_live_uav ? 2 : 1.5,
                    dashArray: uav.is_live_uav ? undefined : "6 5",
                    fillColor: uav.is_live_uav ? "#43805B" : "#A8B49A",
                    fillOpacity: uav.is_live_uav ? 0.12 : 0.04,
                  }}
                >
                  <Popup>
                    <div className="text-xs">
                      <div className="font-semibold text-[#354B32]">{uav.name}</div>
                      <div className="text-[#77796E]">
                        {uav.is_live_uav ? "Current Simulation Coverage" : "Historical Coverage"} ·{" "}
                        {uav.source_id}
                      </div>
                    </div>
                  </Popup>
                </Polygon>
              ))}

              <Polyline
                positions={uavMission.waypoints.map((w) => [w.coords.lat, w.coords.lng])}
                pathOptions={{ color: "#737B45", weight: 2, dashArray: "4 6", opacity: 0.7 }}
              />

              {uavState.trail.length >= 2 && (
                <Polyline
                  positions={uavState.trail.map((p) => [p.lat, p.lng])}
                  pathOptions={{ color: "#354B32", weight: 3, opacity: 0.9 }}
                />
              )}

              {uavState.footprintPolygon.length >= 3 && (
                <Polygon
                  positions={uavState.footprintPolygon.map((p) => [p.lat, p.lng])}
                  pathOptions={{
                    color: "#354B32",
                    weight: 1.5,
                    dashArray: "5 4",
                    fillColor: "#43805B",
                    fillOpacity: 0.14,
                  }}
                />
              )}

              {uavMission.waypoints.map((wp) => {
                const visited = uavState.visitedWaypointIndices.includes(wp.index);
                return (
                  <CircleMarker
                    key={`${uavMission.id}-${wp.index}`}
                    center={[wp.coords.lat, wp.coords.lng]}
                    radius={4.5}
                    pathOptions={{
                      color: "#FFFFFF",
                      weight: 1.5,
                      fillColor: visited ? "#43805B" : "#737B45",
                      fillOpacity: 0.9,
                    }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <div className="font-semibold text-[#354B32]">
                          {locale === "ta" ? wp.nameTa : wp.name}
                        </div>
                        <div className="text-[#77796E]">
                          {visited ? "Simulated observation recorded" : "Planned inspection waypoint"}
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}

              <Marker
                position={[uavState.position.lat, uavState.position.lng]}
                icon={uavIcon}
                eventHandlers={{
                  click: () => onSelectFeature({ kind: "uav", id: uavMission.id }),
                }}
              >
                <Popup>
                  <div className="space-y-0.5 text-xs">
                    <div className="font-bold text-[#354B32]">SIMULATED UAV ({uavMission.id})</div>
                    <div>
                      {t.uavStatusLabels[uavState.status]} · Hdg {uavState.headingDeg}°
                    </div>
                    <div className="text-[#77796E]">
                      Alt {uavState.altitudeM}m · Battery {uavState.batteryPct.toFixed(0)}%
                    </div>
                  </div>
                </Popup>
              </Marker>
            </LayerGroup>
          )}

          {/* 5. Dynamic Road Network Layer */}
          {layers.roads && (
            <LayerGroup>
              {analysis?.road_segments.map((seg) => {
                const isSelected =
                  selectedFeature?.kind === "road" && selectedFeature.id === seg.id;
                const pos = seg.coordinates.map((p) => [p.lat, p.lng] as [number, number]);
                return (
                  <LayerGroup key={seg.id}>
                    {isSelected && (
                      <Polyline
                        positions={pos}
                        pathOptions={{ color: "#354B32", weight: 9, opacity: 0.85 }}
                      />
                    )}
                    <Polyline
                      positions={pos}
                      pathOptions={{
                        color: roadStrokeColor(seg),
                        weight: seg.simulated_closed ? 5 : 4,
                        dashArray: seg.status === "uncertain" ? "6 6" : undefined,
                        opacity: 0.92,
                      }}
                      eventHandlers={{
                        click: () => onSelectFeature({ kind: "road", id: seg.id }),
                      }}
                    >
                      <Popup>
                        <div className="space-y-1 text-xs">
                          <div className="font-semibold text-[#292D27]">
                            {seg.id} · {locale === "ta" ? seg.name_ta : seg.name}
                          </div>
                          <div className="text-[#77796E]">
                            {seg.from_node} ↔ {seg.to_node} · {t.statusLabels[seg.status]} ·{" "}
                            {seg.length_m}m
                          </div>
                          <div className="text-[11px] text-[#737B45]">
                            Risk {formatPct(seg.flood_risk)} · Simulated Fixture · Ref:{" "}
                            {seg.evidence_ref}
                          </div>
                        </div>
                      </Popup>
                    </Polyline>
                  </LayerGroup>
                );
              })}
            </LayerGroup>
          )}

          {/* 6. Dynamic NetworkX Rescue Routes */}
          {layers.routes && (
            <LayerGroup>
              {analysis?.communities.map((com) => (
                <LayerGroup key={`routes-${com.id}`}>
                  {com.primary_route_coords.length >= 2 && (
                    <Polyline
                      positions={com.primary_route_coords.map((p) => [p.lat, p.lng])}
                      pathOptions={{ color: "#354B32", weight: 4, opacity: 0.9 }}
                    >
                      <Popup>
                        <div className="text-xs">
                          <div className="font-semibold text-[#354B32]">
                            Primary Rescue Route: {locale === "ta" ? com.name_ta : com.name}
                          </div>
                          <div className="text-[#77796E]">
                            To {com.nearest_hospital_or_shelter} ({com.distance_to_hub_m}m)
                          </div>
                        </div>
                      </Popup>
                    </Polyline>
                  )}
                  {com.alternative_route_coords.length >= 2 && (
                    <Polyline
                      positions={com.alternative_route_coords.map((p) => [p.lat, p.lng])}
                      pathOptions={{
                        color: "#737B45",
                        weight: 3,
                        dashArray: "7 6",
                        opacity: 0.85,
                      }}
                    >
                      <Popup>
                        <div className="text-xs">
                          <div className="font-semibold text-[#737B45]">
                            Alternative Route: {locale === "ta" ? com.name_ta : com.name}
                          </div>
                        </div>
                      </Popup>
                    </Polyline>
                  )}
                </LayerGroup>
              ))}
            </LayerGroup>
          )}

          {/* 3. Geographic Uncertainty Zones */}
          {layers.uncertainty && (
            <LayerGroup>
              {analysis?.blind_spots.map((bs) => (
                <Circle
                  key={bs.id}
                  center={[bs.location.lat, bs.location.lng]}
                  radius={bs.radius_meters}
                  pathOptions={{
                    color: "#737B45",
                    weight: 1.5,
                    fillColor: "#A8B49A",
                    fillOpacity: 0.24,
                  }}
                >
                  <Popup>
                    <div className="space-y-1 text-xs">
                      <div className="font-semibold text-[#737B45]">
                        {locale === "ta" ? bs.title_ta : bs.title}
                      </div>
                      <div>{locale === "ta" ? bs.reason_ta : bs.reason}</div>
                      <div className="text-[11px] text-[#77796E]">
                        Uncertainty radius: {bs.radius_meters}m · Age {bs.evidence_age_hours}h · Conf{" "}
                        {formatPct(bs.confidence)}
                      </div>
                    </div>
                  </Popup>
                </Circle>
              ))}
            </LayerGroup>
          )}

          {/* 2. Hazards & Observations */}
          {layers.hazards && (
            <LayerGroup>
              {analysis?.hazards.map((haz) => {
                const isCritical = haz.severity === "critical";
                const color = isCritical ? "#B84D42" : "#C47B55";
                return (
                  <Circle
                    key={haz.id}
                    center={[haz.location.lat, haz.location.lng]}
                    radius={haz.radius_meters}
                    pathOptions={{ color, weight: 2, fillColor: color, fillOpacity: 0.22 }}
                    eventHandlers={{
                      click: () => onSelectFeature({ kind: "hazard", id: haz.id }),
                    }}
                  >
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold" style={{ color }}>
                          {locale === "ta" ? haz.title_ta : haz.title}
                        </div>
                        <div className="text-[#77796E]">
                          {t.statusLabels[haz.severity]} · CEP {haz.uncertainty.cep_meters}m ·{" "}
                          {haz.confirmed ? "Confirmed" : "Suspected (Simulated)"}
                        </div>
                      </div>
                    </Popup>
                  </Circle>
                );
              })}

              {analysis?.observations.map((obs) => {
                const fill =
                  obs.verification_status === "verified"
                    ? "#43805B"
                    : obs.verification_status === "simulated"
                      ? "#C47B55"
                      : "#C28A35";
                return (
                  <CircleMarker
                    key={obs.id}
                    center={[obs.location.lat, obs.location.lng]}
                    radius={4.5}
                    pathOptions={{ color: "#FFFFFF", weight: 1.5, fillColor: fill, fillOpacity: 0.95 }}
                  >
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold">
                          {obs.id} · {locale === "ta" ? obs.title_ta : obs.title}
                        </div>
                        <div className="text-[#77796E]">
                          {t.statusLabels[obs.verification_status]} · {obs.provenance.source_type}
                        </div>
                        <div className="text-[#737B45]">
                          CEP {obs.uncertainty.cep_meters}m · Conf{" "}
                          {formatPct(obs.uncertainty.confidence)}
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </LayerGroup>
          )}

          {/* 7. Communities */}
          {layers.communities && (
            <LayerGroup>
              {analysis?.communities.map((com) => {
                const isSelected =
                  selectedFeature?.kind === "community" && selectedFeature.id === com.id;
                const fill =
                  com.access_status === "cut_off"
                    ? "#B84D42"
                    : com.access_status === "reachable"
                      ? "#43805B"
                      : "#C28A35";
                return (
                  <CircleMarker
                    key={com.id}
                    center={[com.location.lat, com.location.lng]}
                    radius={isSelected ? 9 : 6.5}
                    pathOptions={{
                      color: isSelected ? "#354B32" : "#FFFFFF",
                      weight: isSelected ? 3 : 2,
                      fillColor: fill,
                      fillOpacity: 1,
                    }}
                    eventHandlers={{
                      click: () => onSelectFeature({ kind: "community", id: com.id }),
                    }}
                  >
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold">
                          {locale === "ta" ? com.name_ta : com.name}
                        </div>
                        <div className="text-[#77796E]">
                          {t.statusLabels[com.access_status]} · Pop:{" "}
                          {com.population_at_risk.toLocaleString()}
                        </div>
                        <div className="text-[#354B32]">
                          {com.nearest_hospital_or_shelter && com.distance_to_hub_m !== null
                            ? `${com.nearest_hospital_or_shelter} (${com.distance_to_hub_m}m)`
                            : t.noAltRoute}
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </LayerGroup>
          )}

          {/* 8. NBO Inspection Targets */}
          {layers.nbo && (
            <LayerGroup>
              {analysis?.recommendations.map((rec) => {
                const isSelected =
                  selectedFeature?.kind === "nbo" && selectedFeature.id === rec.id;
                return (
                  <CircleMarker
                    key={rec.id}
                    center={[rec.target_location.lat, rec.target_location.lng]}
                    radius={isSelected ? 11 : 8.5}
                    pathOptions={{
                      color: isSelected ? "#C47B55" : "#FFFFFF",
                      weight: isSelected ? 3 : 2,
                      fillColor: "#354B32",
                      fillOpacity: 0.95,
                    }}
                    eventHandlers={{
                      click: () => onSelectFeature({ kind: "nbo", id: rec.id }),
                    }}
                  >
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-[#354B32]">
                          NBO #{rec.rank} · Score {rec.lenslock_score.toFixed(2)}
                        </div>
                        <div className="font-medium">
                          {locale === "ta" ? rec.target_name_ta : rec.target_name}
                        </div>
                        <div className="text-[#77796E]">
                          {locale === "ta" ? rec.rationale_ta : rec.rationale}
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </LayerGroup>
          )}
        </MapContainer>
      </div>

      {/* Dynamic Legend matching active layers */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#EAE5D9] pt-2 text-[11px] text-[#292D27]">
        {!anyLayerVisible && (
          <span className="text-[#77796E]">{t.legendLabels.noVisibleLayers}</span>
        )}
        {layers.wetland && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 rounded-xs border border-[#A8B49A] bg-[#A8B49A]/40" />
            {t.legendLabels.wetland}
          </span>
        )}
        {layers.roads && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-4 bg-[#43805B]" />
              {t.statusLabels.open}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-4 bg-[#C47B55]" />
              {t.statusLabels.restricted}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-4 bg-[#B84D42]" />
              {t.statusLabels.blocked}
            </span>
          </>
        )}
        {layers.hazards && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C47B55]/70 border border-[#B84D42]" />
            {t.legendLabels.suspectedFlood}
          </span>
        )}
        {layers.uncertainty && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#A8B49A]/60 border border-[#737B45]" />
            {t.legendLabels.uncertainty}
          </span>
        )}
        {layers.uav && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3.5 border border-[#43805B] bg-[#43805B]/20" />
            {t.legendLabels.uavLive}
          </span>
        )}
        {layers.nbo && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#354B32]" />
            {t.legendLabels.nboTarget}
          </span>
        )}
        {layers.routes && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#354B32]" />
              {t.legendLabels.rescueRoute}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#737B45]" />
              {t.legendLabels.altRoute}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
