import { Target, TrendingUp, TrendingDown } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";

interface SavingsRateProps {
  totalIncome: number;
  totalExpenses: number;
  allTransactions: Transaction[];
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

// Import from insightCalculations or redefine
function calcSavingsRate(income: number, expenses: number) {
  const rate = income > 0 ? ((income - expenses) / income) * 100 : 0;
  const targetRate = 20;

  let status: "excellent" | "good" | "fair" | "poor";
  if (rate >= 30) status = "excellent";
  else if (rate >= 20) status = "good";
  else if (rate >= 10) status = "fair";
  else status = "poor";

  return { rate, status, targetRate };
}

const months = [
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

export function SavingsRate({
  totalIncome,
  totalExpenses,
  allTransactions,
  rates,
  displayCurrency,
}: SavingsRateProps) {
  useCurrency();

  const savingsData = calcSavingsRate(totalIncome, totalExpenses);
  const hasData = totalIncome > 0;

  // Calculate last 3 months of savings rates for trend
  const today = new Date();
  const historicalRates: { month: string; rate: number }[] = [];

  for (let i = 2; i >= 0; i--) {
    const targetDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const monthName = months[targetDate.getMonth()];
    const year = targetDate.getFullYear();

    const monthTransactions = allTransactions.filter((t) => {
      const tDate = new Date(t.date);
      return (
        tDate.getMonth() === targetDate.getMonth() &&
        tDate.getFullYear() === year
      );
    });

    const income = monthTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => {
        const rate = rates.rates[t.currency] || 1;
        const displayRate = rates.rates[displayCurrency] || 1;
        return sum + (t.amount / rate) * displayRate;
      }, 0);

    const expenses = monthTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => {
        const rate = rates.rates[t.currency] || 1;
        const displayRate = rates.rates[displayCurrency] || 1;
        return sum + (t.amount / rate) * displayRate;
      }, 0);

    const rate = income > 0 ? ((income - expenses) / income) * 100 : 0;
    historicalRates.push({ month: monthName.slice(0, 3), rate });
  }

  const getStatusColor = () => {
    switch (savingsData.status) {
      case "excellent":
        return "text-accent-green";
      case "good":
        return "text-accent-green";
      case "fair":
        return "text-yellow-400";
      case "poor":
        return "text-accent-red";
    }
  };

  const getStatusBgColor = () => {
    switch (savingsData.status) {
      case "excellent":
        return "bg-accent-green";
      case "good":
        return "bg-accent-green";
      case "fair":
        return "bg-yellow-400";
      case "poor":
        return "bg-accent-red";
    }
  };

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <Target size={18} className="text-accent-green" />
          <h3 className="text-lg font-medium text-white">Savings Rate</h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">
            Add income to track savings rate
          </p>
        </div>
      </div>
    );
  }

  // Determine trend
  const currentRate = savingsData.rate;
  const previousRate =
    historicalRates.length > 1
      ? historicalRates[historicalRates.length - 2].rate
      : currentRate;
  const trend =
    currentRate > previousRate
      ? "up"
      : currentRate < previousRate
        ? "down"
        : "stable";

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Target size={18} className="text-accent-green" />
        <h3 className="text-lg font-medium text-white">Savings Rate</h3>
      </div>

      {/* Current Rate */}
      <div className="text-center mb-4">
        <div className="flex items-center justify-center gap-2">
          <span className={`text-4xl font-extrabold ${getStatusColor()}`}>
            {savingsData.rate.toFixed(1)}%
          </span>
          {trend === "up" && (
            <TrendingUp size={20} className="text-accent-green" />
          )}
          {trend === "down" && (
            <TrendingDown size={20} className="text-accent-red" />
          )}
        </div>
        <p className={`text-sm font-medium capitalize ${getStatusColor()}`}>
          {savingsData.status}
        </p>
      </div>

      {/* Target Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-white/40">
            Target: {savingsData.targetRate}%
          </span>
          <span className="text-xs text-white/60">
            {savingsData.rate >= savingsData.targetRate
              ? "Goal met!"
              : `${(savingsData.targetRate - savingsData.rate).toFixed(1)}% to go`}
          </span>
        </div>
        <div className="h-3 bg-white/10 rounded-full overflow-hidden relative">
          {/* Target marker */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white/60"
            style={{ left: `${savingsData.targetRate}%` }}
          />
          {/* Current rate bar */}
          <div
            className={`h-full rounded-full transition-all ${getStatusBgColor()}`}
            style={{
              width: `${Math.min(100, Math.max(0, savingsData.rate))}%`,
            }}
          />
        </div>
      </div>

      {/* 3-Month Trend */}
      <div>
        <p className="text-xs text-white/40 mb-2">3-Month Trend</p>
        <div className="flex items-end gap-2 h-12">
          {historicalRates.map((item) => {
            const maxRate = Math.max(
              ...historicalRates.map((r) => Math.abs(r.rate)),
              1,
            );
            const height = (Math.abs(item.rate) / maxRate) * 100;
            return (
              <div
                key={item.month}
                className="flex-1 flex flex-col items-center"
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    item.rate >= 20
                      ? "bg-accent-green"
                      : item.rate >= 0
                        ? "bg-yellow-400"
                        : "bg-accent-red"
                  }`}
                  style={{ height: `${Math.max(4, height)}%` }}
                />
                <span className="text-[10px] text-white/40 mt-1">
                  {item.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
