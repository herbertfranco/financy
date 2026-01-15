import { LayoutGrid, Lightbulb } from "lucide-react";

type TabId = "dashboard" | "insights";

interface Tab {
  id: TabId;
  label: string;
}

interface TabNavigationProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const TABS: Tab[] = [
  {
    id: "dashboard",
    label: "Dashboard",
  },
  {
    id: "insights",
    label: "Insights",
  },
];

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  const activeIndex = TABS.findIndex((tab) => tab.id === activeTab);

  return (
    <div className="bg-white/5 p-1.5 rounded-full flex items-center gap-2.5 relative">
      {/* Sliding background */}
      <div
        className="absolute bg-[#abfa5c] rounded-full transition-all duration-300 ease-in-out"
        style={{
          height: "calc(100% - 12px)",
          top: "6px",
          width: activeIndex === 0 ? "140px" : "120px",
          left: activeIndex === 0 ? "6px" : "152px",
        }}
      />

      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`relative z-10 flex items-center gap-2 rounded-full transition-colors duration-300 text-base px-4 py-[18px] ${
              isActive
                ? "text-[#1d3c06] font-semibold"
                : "text-white font-medium hover:bg-white/10"
            }`}
          >
            {tab.id === "dashboard" ? (
              <LayoutGrid
                size={16}
                className={isActive ? "text-[#1d3c06]" : "text-white"}
              />
            ) : (
              <Lightbulb
                size={16}
                className={isActive ? "text-[#1d3c06]" : "text-white"}
              />
            )}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export type { TabId };
