import { Zap, AlertTriangle, CheckCircle } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";
import { calculateSpendingVelocity } from "../../lib/insightCalculations";

interface SpendingVelocityProps {
  transactions: Transaction[];
  totalIncome: number;
  selectedMonth: string;
  selectedYear: number;
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

export function SpendingVelocity({
  transactions,
  totalIncome,
  selectedMonth,
  selectedYear,
  rates,
  displayCurrency,
}: SpendingVelocityProps) {
  const { format } = useCurrency();

  const velocity = calculateSpendingVelocity(
    transactions,
    totalIncome,
    selectedMonth,
    selectedYear,
    displayCurrency,
    rates,
  );

  const hasData = velocity.dailyAverage > 0 || totalIncome > 0;

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <h3 className="text-lg font-medium text-white mb-4">
          Spending Velocity
        </h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">
            No spending data available
          </p>
        </div>
      </div>
    );
  }

  const progressPercent = Math.min(
    100,
    (velocity.daysElapsed / velocity.daysInMonth) * 100,
  );
  const spendingPercent =
    totalIncome > 0
      ? Math.min(100, (velocity.projectedTotal / totalIncome) * 100)
      : 0;

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Zap size={18} className="text-yellow-400" />
        <h3 className="text-lg font-medium text-white">Spending Velocity</h3>
      </div>

      {/* Daily Average */}
      <div className="mb-4">
        <p className="text-sm text-white/60 mb-1">Daily Average</p>
        <p className="text-2xl font-bold text-white">
          {format(velocity.dailyAverage)}
          <span className="text-sm font-normal text-white/40">/day</span>
        </p>
      </div>

      {/* Month Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-white/40">Month Progress</span>
          <span className="text-xs text-white/60">
            Day {velocity.daysElapsed} of {velocity.daysInMonth}
          </span>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-white/40 rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Projected vs Income */}
      <div className="bg-white/5 rounded-2xl p-3 mb-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-white/60">Projected Spending</span>
          {velocity.onTrack ? (
            <CheckCircle size={16} className="text-accent-green" />
          ) : (
            <AlertTriangle size={16} className="text-accent-red" />
          )}
        </div>
        <p
          className={`text-xl font-bold ${velocity.onTrack ? "text-white" : "text-accent-red"}`}
        >
          {format(velocity.projectedTotal)}
        </p>
        <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              spendingPercent > 100
                ? "bg-accent-red"
                : spendingPercent > 80
                  ? "bg-yellow-400"
                  : "bg-accent-green"
            }`}
            style={{ width: `${Math.min(100, spendingPercent)}%` }}
          />
        </div>
        <p className="text-xs text-white/40 mt-1">
          {spendingPercent.toFixed(0)}% of income ({format(totalIncome)})
        </p>
      </div>

      {/* Projected Savings */}
      <div className="text-center">
        <p className="text-xs text-white/40 mb-1">Projected Savings</p>
        <p
          className={`text-lg font-bold ${velocity.projectedSavings >= 0 ? "text-accent-green" : "text-accent-red"}`}
        >
          {velocity.projectedSavings >= 0 ? "+" : ""}
          {format(velocity.projectedSavings)}
        </p>
      </div>
    </div>
  );
}
