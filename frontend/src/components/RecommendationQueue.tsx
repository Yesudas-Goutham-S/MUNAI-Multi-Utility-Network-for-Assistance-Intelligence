import { useState } from "react";

import type { Locale, TranslationDictionary } from "../i18n/translations";
import { formatPct } from "../modules/lenslock";
import type { ActivityEvent, NboWeights, ObservationRecommendation } from "../services/types";

interface RecommendationQueueProps {
  t: TranslationDictionary;
  locale: Locale;
  recommendations: ObservationRecommendation[];
  aiBrief: string;
  aiMode: string;
  activityEvents: ActivityEvent[];
  weights: NboWeights;
  effectiveWeights: NboWeights;
  onChangeWeights: (next: NboWeights, changedLabel?: string) => void;
  onResetWeights: () => void;
  onSaveWeights: () => void;
}

export function normalizeWeightsWithPivot(
  current: NboWeights,
  pivotKey: keyof NboWeights,
  newValue: number,
): NboWeights {
  const clamped = Math.min(1, Math.max(0, newValue));
  const keys = Object.keys(current) as (keyof NboWeights)[];
  const others = keys.filter((k) => k !== pivotKey);
  const otherSum = others.reduce((acc, k) => acc + current[k], 0);
  const remaining = Math.max(0, 1 - clamped);

  const next: NboWeights = { ...current, [pivotKey]: Number(clamped.toFixed(2)) };
  if (otherSum <= 0.0001) {
    const share = Number((remaining / others.length).toFixed(2));
    others.forEach((k) => {
      next[k] = share;
    });
  } else {
    others.forEach((k) => {
      next[k] = Number(((current[k] / otherSum) * remaining).toFixed(2));
    });
  }
  return next;
}

export function RecommendationQueue({
  t,
  locale,
  recommendations,
  aiBrief,
  aiMode,
  activityEvents,
  weights,
  effectiveWeights,
  onChangeWeights,
  onResetWeights,
  onSaveWeights,
}: RecommendationQueueProps) {
  const [savedToast, setSavedToast] = useState(false);

  const handleSlider = (field: keyof NboWeights, label: string, rawVal: number) => {
    const normalized = normalizeWeightsWithPivot(weights, field, rawVal);
    onChangeWeights(normalized, `${label} -> ${normalized[field].toFixed(2)}`);
  };

  const handleSave = () => {
    onSaveWeights();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <aside className="flex flex-col gap-3">
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-3.5 shadow-xs">
        <div className="border-b border-[#EAE5D9] pb-2">
          <h2 className="text-sm font-bold text-[#354B32]">{t.nboTitle}</h2>
          <p className="text-xs text-[#77796E]">{t.nboSubtitle}</p>
        </div>

        <div className="mt-2.5 space-y-2.5">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="rounded-md border border-[#E5E0D3] bg-[#F4F1E8]/55 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#354B32]">
                  #{rec.rank} · {t.localityLabels[rec.locality]}
                </span>
                <span className="rounded bg-[#354B32] px-2 py-0.5 text-[11px] font-semibold text-[#FFFFFF]">
                  NBO {rec.lenslock_score.toFixed(2)}
                </span>
              </div>

              <div className="mt-1 text-xs font-semibold text-[#292D27]">
                {locale === "ta" ? rec.target_name_ta : rec.target_name}
              </div>
              <div className="mt-0.5 text-[11px] text-[#77796E]">
                {locale === "ta" ? rec.recommended_action_ta : rec.recommended_action}
              </div>
              <div className="mt-0.5 text-[11px] text-[#737B45]">
                {locale === "ta" ? rec.rationale_ta : rec.rationale}
              </div>

              <div className="mt-2 grid grid-cols-5 gap-1 text-center text-[10px] text-[#77796E]">
                <div className="rounded bg-[#FFFFFF] p-1 border border-[#EAE5D9]">
                  <div>Unc</div>
                  <div className="font-semibold text-[#292D27]">
                    {rec.score_components.uncertainty.toFixed(2)}
                  </div>
                </div>
                <div className="rounded bg-[#FFFFFF] p-1 border border-[#EAE5D9]">
                  <div>Sev</div>
                  <div className="font-semibold text-[#292D27]">
                    {rec.score_components.severity.toFixed(2)}
                  </div>
                </div>
                <div className="rounded bg-[#FFFFFF] p-1 border border-[#EAE5D9]">
                  <div>Iso</div>
                  <div className="font-semibold text-[#292D27]">
                    {rec.score_components.isolation_impact.toFixed(2)}
                  </div>
                </div>
                <div className="rounded bg-[#FFFFFF] p-1 border border-[#EAE5D9]">
                  <div>Age</div>
                  <div className="font-semibold text-[#292D27]">
                    {rec.score_components.evidence_staleness.toFixed(2)}
                  </div>
                </div>
                <div className="rounded bg-[#FFFFFF] p-1 border border-[#EAE5D9]">
                  <div>Gap</div>
                  <div className="font-semibold text-[#292D27]">
                    {rec.score_components.coverage_gap.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-[#737B45]">
                <span>Est. Info Gain: ~{formatPct(rec.expected_uncertainty_reduction)}</span>
                <span className="font-medium text-[#354B32]">
                  {t.assetLabels[rec.recommended_asset]}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Always-accessible Normalized Weights */}
        <div className="mt-3 rounded border border-[#EAE5D9] bg-[#F4F1E8]/55 p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#354B32]">{t.nboWeightsHeading}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onResetWeights}
                className="rounded border border-[#D9D4C7] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-medium text-[#292D27] hover:bg-[#EAE5D9]"
              >
                {t.nboResetWeightsBtn}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="rounded bg-[#354B32] px-2 py-0.5 text-[11px] font-medium text-[#FFFFFF]"
              >
                {t.nboSaveWeightsBtn}
              </button>
            </div>
          </div>

          {savedToast && (
            <div className="mt-1 text-[11px] font-medium text-[#43805B]">{t.nboSavedNotice}</div>
          )}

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
              <label key={field} className="flex flex-col gap-0.5 text-[#292D27]">
                <span>
                  {label}: <strong>{effectiveWeights[field].toFixed(2)}</strong>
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
        </div>
      </div>

      {/* Operational Brief */}
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#292D27]">{t.aiBriefTitle}</h3>
          <span className="rounded bg-[#F4F1E8] px-2 py-0.5 text-[10px] font-medium text-[#737B45]">
            {aiMode === "gemini_live" ? "Gemini Live" : "Simulated Scenario"}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#292D27]">{aiBrief}</p>
      </div>

      {/* Structured Activity Timeline */}
      <div className="rounded-lg border border-[#DED9CC] bg-[#FFFFFF] p-3.5 shadow-xs">
        <h3 className="text-xs font-bold text-[#292D27]">{t.changesTitle}</h3>
        {activityEvents.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-[#77796E]">{t.eventsEmpty}</p>
        ) : (
          <ul className="mt-2 max-h-[210px] space-y-1.5 overflow-y-auto pr-1 text-[11px]">
            {activityEvents.map((evt) => (
              <li
                key={evt.id}
                className="rounded border border-[#EAE5D9] bg-[#F4F1E8]/50 px-2 py-1.5"
              >
                <div className="flex items-center justify-between text-[10px] text-[#737B45]">
                  <span className="font-semibold">
                    {evt.event_type.replace(/_/g, " ")} · {evt.locality}
                  </span>
                  <span>{new Date(evt.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="mt-0.5 text-[#292D27]">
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
