import { RefreshCw } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";
import { detectRecurringExpenses } from "../../lib/insightCalculations";

interface RecurringExpensesProps {
  transactions: Transaction[];
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

export function RecurringExpenses({
  transactions,
  rates,
  displayCurrency,
}: RecurringExpensesProps) {
  const { format } = useCurrency();

  const recurringExpenses = detectRecurringExpenses(
    transactions,
    displayCurrency,
    rates,
  );
  const hasData = recurringExpenses.length > 0;

  const totalMonthlyRecurring = recurringExpenses
    .filter((e) => e.frequency === "monthly")
    .reduce((sum, e) => sum + e.estimatedAmount, 0);

  const getFrequencyLabel = (freq: string) => {
    switch (freq) {
      case "weekly":
        return "Weekly";
      case "monthly":
        return "Monthly";
      default:
        return "Recurring";
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "bg-accent-green";
    if (confidence >= 0.5) return "bg-yellow-400";
    return "bg-orange-400";
  };

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw size={18} className="text-blue-400" />
          <h3 className="text-lg font-medium text-white">Recurring Expenses</h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">
            Add more transactions to detect recurring patterns
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-[32px] pt-6 px-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <RefreshCw size={18} className="text-blue-400" />
          <h3 className="text-lg font-medium text-white">Recurring Expenses</h3>
        </div>
      </div>

      {/* Monthly Total */}
      {totalMonthlyRecurring > 0 && (
        <div className="bg-white/5 rounded-2xl p-3 mb-4">
          <p className="text-xs text-white/40 mb-1">Est. Monthly Recurring</p>
          <p className="text-xl font-bold text-accent-red">
            {format(totalMonthlyRecurring)}
          </p>
        </div>
      )}

      {/* Detected Items */}
      <div className="space-y-2 flex-1 overflow-y-auto scrollbar-hide pb-6">
        {recurringExpenses.slice(0, 5).map((expense) => (
          <div
            key={expense.description}
            className="flex items-center gap-3 bg-white/5 rounded-2xl p-3"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-white truncate">
                  {expense.description}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 bg-white/10 rounded text-white/60 shrink-0">
                  {getFrequencyLabel(expense.frequency)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-white/40">
                  {expense.occurrences} occurrences
                </span>
                <div className="flex items-center gap-1">
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${getConfidenceColor(expense.confidence)}`}
                  />
                  <span className="text-[10px] text-white/40">
                    {(expense.confidence * 100).toFixed(0)}% confidence
                  </span>
                </div>
              </div>
            </div>
            <span className="text-sm font-bold text-accent-red shrink-0">
              ~{format(expense.estimatedAmount)}
            </span>
          </div>
        ))}
      </div>

      {recurringExpenses.length > 5 && (
        <p className="text-xs text-white/40 text-center py-3">
          +{recurringExpenses.length - 5} more detected
        </p>
      )}
    </div>
  );
}
