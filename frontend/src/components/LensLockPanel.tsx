import { useState, type ChangeEvent, type FormEvent } from "react";

import type { Locale, TranslationDictionary } from "../i18n/translations";
import { formatPct } from "../modules/lenslock";
import type {
  LocalityName,
  Observation,
  ObservationCreateRequest,
  SeverityLevel,
} from "../services/types";

interface LensLockPanelProps {
  t: TranslationDictionary;
  locale: Locale;
  observations: Observation[];
  onSubmitObservation: (payload: ObservationCreateRequest) => Promise<void>;
  onVerifyObservation: (
    obsId: string,
    verification: "verified" | "unverified",
    review: "approved" | "flagged",
  ) => Promise<void>;
}

const DEFAULT_COORDS: Record<LocalityName, { lat: number; lng: number }> = {
  Velachery: { lat: 12.9754, lng: 80.2196 },
  Pallikaranai: { lat: 12.9482, lng: 80.2138 },
  Madipakkam: { lat: 12.9668, lng: 80.2065 },
};

export function LensLockPanel({
  t,
  locale,
  observations,
  onSubmitObservation,
  onVerifyObservation,
}: LensLockPanelProps) {
  const [locality, setLocality] = useState<LocalityName>("Pallikaranai");
  const [title, setTitle] = useState("Nadir UAV Check: Radial Causeway");
  const [obsType, setObsType] =
    useState<ObservationCreateRequest["observation_type"]>("clear_corridor");
  const [sourceType, setSourceType] =
    useState<ObservationCreateRequest["source_type"]>("uav_optical");
  const [lat, setLat] = useState(12.9482);
  const [lng, setLng] = useState(80.2138);
  const [uncertaintyM, setUncertaintyM] = useState(8);
  const [waterDepthCm, setWaterDepthCm] = useState(12);
  const [severity, setSeverity] = useState<SeverityLevel>("low");
  const [notes, setNotes] = useState("Clear shoulder confirmed for emergency transit.");
  const [imageFilename, setImageFilename] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLocalitySelect = (loc: LocalityName) => {
    setLocality(loc);
    setLat(DEFAULT_COORDS[loc].lat);
    setLng(DEFAULT_COORDS[loc].lng);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setImageBase64(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitObservation({
        locality,
        title,
        observation_type: obsType,
        lat,
        lng,
        observation_timestamp: new Date().toISOString(),
        source_type: sourceType,
        uncertainty_radius_m: uncertaintyM,
        water_depth_cm: waterDepthCm,
        severity,
        notes,
        image_filename: imageFilename,
        image_base64: imageBase64,
        gnss_constellation: "NavIC+GPS",
        navic_lock: sourceType !== "citizen_report",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-4 shadow-xs">
      <div className="mb-3 border-b border-[#EAE5D9] pb-2">
        <h2 className="text-sm font-bold text-[#292D27]">{t.lenslockTitle}</h2>
        <p className="text-xs text-[#77796E]">
          Evidence ingestion with provenance, CEP uncertainty, and human review
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Ingestion Form */}
        <form onSubmit={handleSubmit} className="space-y-2.5 lg:col-span-5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Locality</span>
              <select
                value={locality}
                onChange={(e) => handleLocalitySelect(e.target.value as LocalityName)}
                className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2 py-1.5 text-[#292D27]"
              >
                <option value="Velachery">Velachery</option>
                <option value="Pallikaranai">Pallikaranai</option>
                <option value="Madipakkam">Madipakkam</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Observation Type</span>
              <select
                value={obsType}
                onChange={(e) =>
                  setObsType(e.target.value as ObservationCreateRequest["observation_type"])
                }
                className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2 py-1.5 text-[#292D27]"
              >
                <option value="clear_corridor">Clear Corridor</option>
                <option value="surface_flooding">Surface Flooding</option>
                <option value="drain_overflow">Drain Overflow</option>
                <option value="road_obstruction">Road Obstruction</option>
                <option value="substation_risk">Substation Risk</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-medium text-[#77796E]">Observation Title</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2.5 py-1.5 text-[#292D27]"
            />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Latitude</span>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(Number(e.target.value))}
                className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Longitude</span>
              <input
                type="number"
                step="0.0001"
                value={lng}
                onChange={(e) => setLng(Number(e.target.value))}
                className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Uncertainty (m)</span>
              <input
                type="number"
                min={1}
                max={500}
                value={uncertaintyM}
                onChange={(e) => setUncertaintyM(Number(e.target.value))}
                className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-1.5"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Source</span>
              <select
                value={sourceType}
                onChange={(e) =>
                  setSourceType(e.target.value as ObservationCreateRequest["source_type"])
                }
                className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2 py-1.5"
              >
                <option value="uav_optical">UAV Optical</option>
                <option value="uav_thermal">UAV Thermal</option>
                <option value="ground_unit">Ground Unit</option>
                <option value="citizen_report">Citizen Report</option>
                <option value="gauge_telemetry">Gauge Telemetry</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Water Depth (cm)</span>
              <input
                type="number"
                min={0}
                value={waterDepthCm}
                onChange={(e) => setWaterDepthCm(Number(e.target.value))}
                className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-1.5"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Severity</span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2 py-1.5"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Upload Image (Optional)</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="rounded border border-[#D9D4C7] bg-[#F4F1E8] px-2 py-1 text-[11px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-[#77796E]">Supporting Notes</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-1.5"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-[#354B32] px-3 py-2 font-semibold text-[#FFFFFF] hover:bg-[#2B3D28] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : t.submitEvidenceBtn}
          </button>
        </form>

        {/* Observation Queue */}
        <div className="space-y-2 lg:col-span-7 max-h-[340px] overflow-y-auto pr-1">
          {observations.map((obs) => (
            <div
              key={obs.id}
              className="rounded-md border border-[#E5E0D3] bg-[#F4F1E8]/50 p-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[#292D27]">
                  {obs.id} · {locale === "ta" ? obs.title_ta : obs.title}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#FFFFFF] px-2 py-0.5 text-[11px] border border-[#D9D4C7] text-[#737B45]">
                    {t.statusLabels[obs.verification_status]} · {t.statusLabels[obs.human_review_status]}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onVerifyObservation(obs.id, "verified", "approved")}
                    className="rounded bg-[#43805B] px-2 py-0.5 text-[11px] font-medium text-[#FFFFFF]"
                  >
                    {t.verifyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onVerifyObservation(obs.id, "unverified", "flagged")}
                    className="rounded border border-[#C28A35] px-2 py-0.5 text-[11px] font-medium text-[#C28A35]"
                  >
                    {t.flagBtn}
                  </button>
                </div>
              </div>
              <div className="mt-1 text-[11px] text-[#77796E]">
                {obs.detection_label} · Source: {obs.provenance.source_type} ({obs.provenance.gnss_constellation}) · CEP{" "}
                {obs.uncertainty.cep_meters}m · Conf {formatPct(obs.uncertainty.confidence)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
