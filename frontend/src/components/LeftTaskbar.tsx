import type { TranslationDictionary } from "../i18n/translations";

export type WorkspaceView = "overview" | "uav" | "lenslock" | "roads" | "deadAngle" | "gnss";

interface LeftTaskbarProps {
  t: TranslationDictionary;
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  counts: {
    observations: number;
    roads: number;
    blindSpots: number;
  };
  uavStatus: string;
}

export function LeftTaskbar({
  t,
  activeView,
  onSelectView,
  counts,
  uavStatus,
}: LeftTaskbarProps) {
  const items: { key: WorkspaceView; label: string; badge?: string | number }[] = [
    { key: "overview", label: t.secondaryTabs.overview },
    {
      key: "uav",
      label: t.secondaryTabs.uav,
      badge: uavStatus === "flying" ? "Live" : undefined,
    },
    { key: "lenslock", label: t.secondaryTabs.lenslock, badge: counts.observations },
    { key: "roads", label: t.secondaryTabs.roads, badge: counts.roads },
    { key: "deadAngle", label: t.secondaryTabs.deadAngle, badge: counts.blindSpots },
    { key: "gnss", label: t.secondaryTabs.gnss },
  ];

  return (
    <nav
      aria-label="Workspace navigation"
      className="w-full shrink-0 border-b border-[#DED9CC] bg-[#FFFFFF] p-2 lg:w-56 lg:border-b-0 lg:border-r lg:p-3"
    >
      <div className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
        {items.map((item) => {
          const active = activeView === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectView(item.key)}
              className={`flex shrink-0 items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#354B32] text-[#FFFFFF]"
                  : "text-[#292D27] hover:bg-[#F4F1E8]"
              }`}
            >
              <span className="truncate">{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    active
                      ? "bg-[#FFFFFF]/20 text-[#FFFFFF]"
                      : "bg-[#F4F1E8] text-[#737B45] border border-[#D9D4C7]"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
