import { ChevronDown, Receipt, Upload } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import { useAuth } from "../../context/AuthContext";
import { CURRENCIES, type Currency } from "../../types";
import { TabNavigation, type TabId } from "./TabNavigation";

interface HeaderProps {
  selectedMonth: string;
  selectedYear: number;
  onMonthChange: (month: string) => void;
  onYearChange: (year: number) => void;
  onAddExpense: () => void;
  onAddIncome: () => void;
  onUploadClick: () => void;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Generate years from 2020 to current year + 1
const currentYear = new Date().getFullYear();
const YEARS = Array.from(
  { length: currentYear - 2020 + 2 },
  (_, i) => 2020 + i,
);

// Currency flags
const CURRENCY_FLAGS: Record<Currency, string> = {
  USD: "🇺🇸",
  AED: "🇦🇪",
  BRL: "🇧🇷",
  THB: "🇹🇭",
};

export function Header({
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
  onAddExpense,
  onAddIncome,
  onUploadClick,
  activeTab,
  onTabChange,
}: HeaderProps) {
  const { displayCurrency, setDisplayCurrency } = useCurrency();
  const { signOut } = useAuth();

  return (
    <header className="flex items-center justify-between px-4 md:px-[68px] py-6">
      {/* Left side - Tab Navigation + Quick Actions */}
      <div className="flex items-center gap-4">
        {/* Tab Navigation */}
        <TabNavigation activeTab={activeTab} onTabChange={onTabChange} />

        <div className="flex items-center gap-2 bg-white/5 p-3 rounded-full">
          {/* Add Expenses */}
          <button
            onClick={onAddExpense}
            className="flex items-center gap-2.5 bg-white/5 px-4 py-3 rounded-full hover:bg-white/10 transition-colors"
          >
            <Receipt size={16} className="text-white" />
            <span className="text-base font-medium text-white">
              Add expenses
            </span>
          </button>

          {/* Add Income */}
          <button
            onClick={onAddIncome}
            className="flex items-center gap-2.5 bg-white/5 px-4 py-3 rounded-full hover:bg-white/10 transition-colors"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className="text-white"
            >
              <path
                d="M14.5 4.5V7M14.5 4.5H12M14.5 4.5L11 8M1.5 11.5V9M1.5 11.5H4M1.5 11.5L5 8M5.5 5.5C5.5 6.88071 6.61929 8 8 8C9.38071 8 10.5 6.88071 10.5 5.5C10.5 4.11929 9.38071 3 8 3C6.61929 3 5.5 4.11929 5.5 5.5ZM5.5 10.5C5.5 11.8807 6.61929 13 8 13C9.38071 13 10.5 11.8807 10.5 10.5C10.5 9.11929 9.38071 8 8 8C6.61929 8 5.5 9.11929 5.5 10.5Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-base font-medium text-white">Add income</span>
          </button>

          {/* Upload */}
          <button
            onClick={onUploadClick}
            className="flex items-center gap-2.5 bg-white/5 px-4 py-3 rounded-full hover:bg-white/10 transition-colors"
          >
            <Upload size={16} className="text-white" />
            <span className="text-base font-medium text-white">Upload</span>
          </button>

          {/* Currency Selector */}
          <div className="relative">
            <select
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value as Currency)}
              className="appearance-none bg-white/5 pl-4 pr-8 py-3 rounded-full text-white text-base font-medium cursor-pointer focus:outline-none hover:bg-white/10 transition-colors"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {CURRENCY_FLAGS[c.code]} {c.code}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none"
            />
          </div>
        </div>
      </div>

      {/* Right side - Month/Year and Logout */}
      <div className="flex items-center gap-4">
        {/* Month/Year container */}
        <div className="flex items-center gap-2 bg-white/5 p-3 rounded-full">
          {/* Month Selector */}
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              className="appearance-none bg-white/5 pl-4 pr-8 py-3 rounded-full text-white text-base font-medium cursor-pointer focus:outline-none hover:bg-white/10 transition-colors"
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none"
            />
          </div>

          {/* Year Selector */}
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => onYearChange(Number(e.target.value))}
              className="appearance-none bg-white/5 pl-4 pr-8 py-3 rounded-full text-white text-base font-medium cursor-pointer focus:outline-none hover:bg-white/10 transition-colors"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none"
            />
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={signOut}
          className="bg-[rgba(171,250,92,0.05)] px-6 py-5 rounded-full text-accent-green text-lg font-medium hover:bg-[rgba(171,250,92,0.1)] transition-colors"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
