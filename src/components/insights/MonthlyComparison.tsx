import { TrendingUp, TrendingDown, Minus, CalendarRange } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";

interface MonthlyComparisonProps {
  currentIncome: number;
  currentExpenses: number;
  previousIncome: number;
  previousExpenses: number;
  currentMonth: string;
  previousMonth: string;
}

export function MonthlyComparison({
  currentIncome,
  currentExpenses,
  previousIncome,
  previousExpenses,
  currentMonth,
  previousMonth,
}: MonthlyComparisonProps) {
  const { format } = useCurrency();

  const currentSavings = currentIncome - currentExpenses;
  const previousSavings = previousIncome - previousExpenses;

  const incomeChange =
    previousIncome > 0
      ? ((currentIncome - previousIncome) / previousIncome) * 100
      : currentIncome > 0
        ? 100
        : 0;

  const expenseChange =
    previousExpenses > 0
      ? ((currentExpenses - previousExpenses) / previousExpenses) * 100
      : currentExpenses > 0
        ? 100
        : 0;

  const savingsChange =
    previousSavings !== 0
      ? ((currentSavings - previousSavings) / Math.abs(previousSavings)) * 100
      : currentSavings > 0
        ? 100
        : currentSavings < 0
          ? -100
          : 0;

  const getTrendIcon = (change: number, isExpense: boolean = false) => {
    if (Math.abs(change) < 1) {
      return <Minus size={14} className="text-white/40" />;
    }
    // For expenses, down is good (green), up is bad (red)
    // For income/savings, up is good (green), down is bad (red)
    const isPositive = isExpense ? change < 0 : change > 0;
    if (change > 0) {
      return (
        <TrendingUp
          size={14}
          className={isPositive ? "text-accent-green" : "text-accent-red"}
        />
      );
    }
    return (
      <TrendingDown
        size={14}
        className={isPositive ? "text-accent-green" : "text-accent-red"}
      />
    );
  };

  const getChangeColor = (change: number, isExpense: boolean = false) => {
    if (Math.abs(change) < 1) return "text-white/40";
    const isPositive = isExpense ? change < 0 : change > 0;
    return isPositive ? "text-accent-green" : "text-accent-red";
  };

  const hasData =
    currentIncome > 0 ||
    currentExpenses > 0 ||
    previousIncome > 0 ||
    previousExpenses > 0;

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <h3 className="text-lg font-medium text-white mb-4">
          Monthly Comparison
        </h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">No data to compare</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <div className="flex items-center gap-2 mb-2">
        <CalendarRange size={18} className="text-accent-green" />
        <h3 className="text-lg font-medium text-white">Monthly Comparison</h3>
      </div>
      <p className="text-xs text-white/40 mb-4">
        {currentMonth} vs {previousMonth}
      </p>

      <div className="space-y-4">
        {/* Income */}
        <div className="bg-white/5 rounded-2xl p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-white/60">Income</span>
            <div
              className={`flex items-center gap-1 ${getChangeColor(incomeChange)}`}
            >
              {getTrendIcon(incomeChange)}
              <span className="text-xs font-medium">
                {incomeChange >= 0 ? "+" : ""}
                {incomeChange.toFixed(0)}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-accent-green">
              {format(currentIncome)}
            </span>
            <span className="text-xs text-white/40">
              was {format(previousIncome)}
            </span>
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-white/5 rounded-2xl p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-white/60">Expenses</span>
            <div
              className={`flex items-center gap-1 ${getChangeColor(expenseChange, true)}`}
            >
              {getTrendIcon(expenseChange, true)}
              <span className="text-xs font-medium">
                {expenseChange >= 0 ? "+" : ""}
                {expenseChange.toFixed(0)}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-accent-red">
              {format(currentExpenses)}
            </span>
            <span className="text-xs text-white/40">
              was {format(previousExpenses)}
            </span>
          </div>
        </div>

        {/* Savings */}
        <div className="bg-white/5 rounded-2xl p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-white/60">Net Savings</span>
            <div
              className={`flex items-center gap-1 ${getChangeColor(savingsChange)}`}
            >
              {getTrendIcon(savingsChange)}
              <span className="text-xs font-medium">
                {savingsChange >= 0 ? "+" : ""}
                {savingsChange.toFixed(0)}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span
              className={`text-lg font-bold ${currentSavings >= 0 ? "text-accent-green" : "text-accent-red"}`}
            >
              {currentSavings >= 0 ? "+" : ""}
              {format(currentSavings)}
            </span>
            <span className="text-xs text-white/40">
              was {previousSavings >= 0 ? "+" : ""}
              {format(previousSavings)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
