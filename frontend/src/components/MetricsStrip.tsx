import type { TranslationDictionary } from "../i18n/translations";
import { formatPct } from "../modules/lenslock";
import type { AnalysisResult } from "../services/types";

interface MetricsStripProps {
  t: TranslationDictionary;
  analysis: AnalysisResult | null;
}

export function MetricsStrip({ t, analysis }: MetricsStripProps) {
  const connectivity = analysis ? formatPct(analysis.network_connectivity_index) : "—";
  const activeHazards = analysis ? String(analysis.hazards.length) : "—";
  const uncertainty = analysis ? formatPct(analysis.mean_uncertainty_index) : "—";
  const attentionCount = analysis
    ? String(analysis.communities.filter((c) => c.access_status !== "reachable").length)
    : "—";

  return (
    <section className="mx-auto grid w-full max-w-[1600px] grid-cols-2 gap-3 px-4 pt-3 lg:grid-cols-4">
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] px-3.5 py-2.5">
        <div className="text-xs text-[#77796E]">{t.connectivityIndex}</div>
        <div className="mt-0.5 text-xl font-bold text-[#354B32]">{connectivity}</div>
      </div>
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] px-3.5 py-2.5">
        <div className="text-xs text-[#77796E]">{t.criticalHazards}</div>
        <div className="mt-0.5 text-xl font-bold text-[#B84D42]">{activeHazards}</div>
      </div>
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] px-3.5 py-2.5">
        <div className="text-xs text-[#77796E]">{t.meanUncertainty}</div>
        <div className="mt-0.5 text-xl font-bold text-[#C28A35]">{uncertainty}</div>
      </div>
      <div className="rounded-md border border-[#DED9CC] bg-[#FFFFFF] px-3.5 py-2.5">
        <div className="text-xs text-[#77796E]">{t.isolatedCommunities}</div>
        <div className="mt-0.5 text-xl font-bold text-[#C47B55]">{attentionCount}</div>
      </div>
    </section>
  );
}
