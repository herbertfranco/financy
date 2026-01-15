import {
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Info,
  HeartPulse,
} from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";
import {
  getCategorySpending,
  calculateSavingsRate,
  generateInsights,
} from "../../lib/insightCalculations";

interface FinancialHealthSummaryProps {
  transactions: Transaction[];
  totalIncome: number;
  totalExpenses: number;
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

export function FinancialHealthSummary({
  transactions,
  totalIncome,
  totalExpenses,
  rates,
  displayCurrency,
}: FinancialHealthSummaryProps) {
  useCurrency();

  const categorySpending = getCategorySpending(
    transactions,
    displayCurrency,
    rates,
  );
  const savingsRateData = calculateSavingsRate(totalIncome, totalExpenses);
  const insights = generateInsights(
    totalIncome,
    totalExpenses,
    categorySpending,
    savingsRateData,
  );

  const hasData = totalIncome > 0 || totalExpenses > 0;

  // Calculate health score (0-100)
  const healthScore = hasData
    ? Math.max(0, Math.min(100, savingsRateData.rate * 2 + 40))
    : 0;

  const getScoreColor = () => {
    if (healthScore >= 80) return "text-accent-green";
    if (healthScore >= 60) return "text-yellow-400";
    if (healthScore >= 40) return "text-orange-400";
    return "text-accent-red";
  };

  const getScoreLabel = () => {
    if (healthScore >= 80) return "Excellent";
    if (healthScore >= 60) return "Good";
    if (healthScore >= 40) return "Fair";
    return "Needs Work";
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "positive":
        return <CheckCircle size={16} className="text-accent-green shrink-0" />;
      case "warning":
        return <AlertTriangle size={16} className="text-yellow-400 shrink-0" />;
      case "negative":
        return <TrendingDown size={16} className="text-accent-red shrink-0" />;
      default:
        return <Info size={16} className="text-blue-400 shrink-0" />;
    }
  };

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <h3 className="text-lg font-medium text-white mb-4">
          Financial Health
        </h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">
            Add transactions to see your financial health summary
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <div className="flex items-center gap-2 mb-6">
        <HeartPulse size={18} className="text-accent-green" />
        <h3 className="text-lg font-medium text-white">Financial Health</h3>
      </div>

      {/* Health Score Gauge - Centered */}
      <div className="flex flex-col items-center mb-6">
        <div className="relative w-28 h-28">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
            <circle
              cx="56"
              cy="56"
              r="48"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="56"
              cy="56"
              r="48"
              stroke={
                healthScore >= 60
                  ? "#abfa5c"
                  : healthScore >= 40
                    ? "#F59E0B"
                    : "#fa5c5c"
              }
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${(healthScore / 100) * 301} 301`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-extrabold ${getScoreColor()}`}>
              {Math.round(healthScore)}
            </span>
            <span className="text-[10px] text-white/60">out of 100</span>
          </div>
        </div>
        <span className={`mt-2 text-sm font-medium ${getScoreColor()}`}>
          {getScoreLabel()}
        </span>
      </div>

      {/* Insights */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-white/60">Key Insights</h4>
        {insights.slice(0, 3).map((insight, index) => (
          <div
            key={index}
            className="flex items-start gap-2 bg-white/5 rounded-2xl p-3"
          >
            {getInsightIcon(insight.type)}
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">{insight.title}</p>
              <p className="text-xs text-white/60">{insight.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
