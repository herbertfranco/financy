import { Store } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";
import { getTopMerchants } from "../../lib/insightCalculations";

interface TopMerchantsProps {
  transactions: Transaction[];
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

export function TopMerchants({
  transactions,
  rates,
  displayCurrency,
}: TopMerchantsProps) {
  const { format } = useCurrency();

  const topMerchants = getTopMerchants(transactions, displayCurrency, rates, 5);
  const hasData = topMerchants.length > 0;

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <h3 className="text-lg font-medium text-white mb-4">Top Merchants</h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">No expense data available</p>
        </div>
      </div>
    );
  }

  const maxAmount = topMerchants[0]?.totalAmount || 1;

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Store size={18} className="text-white/60" />
        <h3 className="text-lg font-medium text-white">Top Merchants</h3>
      </div>

      <div className="space-y-3">
        {topMerchants.map((merchant, index) => (
          <div key={merchant.description} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold text-white/40 w-5">
                  #{index + 1}
                </span>
                <span className="text-sm text-white truncate">
                  {merchant.description}
                </span>
              </div>
              <span className="text-sm font-bold text-accent-red shrink-0">
                {format(merchant.totalAmount)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-red/60 rounded-full transition-all"
                  style={{
                    width: `${(merchant.totalAmount / maxAmount) * 100}%`,
                  }}
                />
              </div>
              <span className="text-xs text-white/40 w-16 text-right">
                {merchant.transactionCount} txn
                {merchant.transactionCount > 1 ? "s" : ""}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
