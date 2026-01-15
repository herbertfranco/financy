import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";
import { getCategorySpending } from "../../lib/insightCalculations";

interface CategorySpendingProps {
  transactions: Transaction[];
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

export function CategorySpending({
  transactions,
  rates,
  displayCurrency,
}: CategorySpendingProps) {
  const { format } = useCurrency();

  const categoryData = getCategorySpending(
    transactions,
    displayCurrency,
    rates,
  );
  const hasData = categoryData.length > 0;

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <h3 className="text-lg font-medium text-white mb-4">
          Spending by Category
        </h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">No expense data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <h3 className="text-lg font-medium text-white mb-4">
        Spending by Category
      </h3>

      {/* Category List with inline percentages */}
      <div className="space-y-3">
        {categoryData.slice(0, 6).map((cat) => (
          <div key={cat.category} className="flex items-center gap-3">
            <div
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: cat.color }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm text-white truncate">
                  {cat.category}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-medium text-white">
                    {format(cat.amount)}
                  </span>
                  <span className="text-xs text-white/40 w-10 text-right">
                    {cat.percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${cat.percentage}%`,
                    backgroundColor: cat.color,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
