import type { Locale, TranslationDictionary } from "../i18n/translations";
import type { HealthResponse, LocalityName } from "../services/types";

interface TopBarProps {
  t: TranslationDictionary;
  locale: Locale;
  onToggleLocale: (next: Locale) => void;
  locality: LocalityName | null;
  onSelectLocality: (loc: LocalityName | null) => void;
  health: HealthResponse | null;
  healthError: boolean;
  loading: boolean;
  onDemoReset: () => void;
}

const LOCALITIES: (LocalityName | null)[] = [null, "Velachery", "Pallikaranai", "Madipakkam"];

export function TopBar({
  t,
  locale,
  onToggleLocale,
  locality,
  onSelectLocality,
  health,
  healthError,
  loading,
  onDemoReset,
}: TopBarProps) {
  return (
    <header className="border-b border-[#DED9CC] bg-[#FFFFFF]">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#354B32] text-sm font-bold text-[#FFFFFF]">
            மு
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-[#292D27]">{t.brandTitle}</h1>
            <p className="text-xs text-[#77796E]">{t.brandSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-[#D9D4C7] bg-[#F4F1E8] p-0.5 text-xs">
            {LOCALITIES.map((loc) => {
              const active = locality === loc;
              const label = loc === null ? t.localityAll : t.localityLabels[loc];
              return (
                <button
                  key={loc ?? "all"}
                  type="button"
                  onClick={() => onSelectLocality(loc)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    active ? "bg-[#354B32] text-[#FFFFFF]" : "text-[#292D27] hover:bg-[#E7E2D4]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex rounded-md border border-[#D9D4C7] bg-[#F4F1E8] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onToggleLocale("en")}
              className={`rounded px-2 py-1 font-medium ${
                locale === "en" ? "bg-[#FFFFFF] text-[#292D27]" : "text-[#77796E]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLocale("ta")}
              className={`rounded px-2 py-1 font-medium ${
                locale === "ta" ? "bg-[#FFFFFF] text-[#292D27]" : "text-[#77796E]"
              }`}
            >
              தமிழ்
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-[#D9D4C7] bg-[#F4F1E8] px-2.5 py-1 text-xs text-[#292D27]">
            <span
              className={`h-2 w-2 rounded-full ${
                health ? "bg-[#43805B]" : healthError ? "bg-[#B84D42]" : "bg-[#C28A35]"
              }`}
            />
            <span>{health ? t.healthOnline : healthError ? t.healthOffline : t.healthChecking}</span>
          </div>

          <button
            type="button"
            onClick={onDemoReset}
            disabled={loading}
            className="rounded-md border border-[#C47B55] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#C47B55] hover:bg-[#F4F1E8] disabled:opacity-50"
          >
            {t.demoResetBtn}
          </button>
        </div>
      </div>
    </header>
  );
}
