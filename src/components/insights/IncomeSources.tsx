import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Wallet } from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction, Currency } from "../../types";
import { getIncomeSources } from "../../lib/insightCalculations";

interface IncomeSourcesProps {
  transactions: Transaction[];
  rates: { rates: Record<string, number> };
  displayCurrency: Currency;
}

const COLORS = ["#abfa5c", "#7dd847", "#4fba32", "#2d9c1d", "#1a7d0f", "#0d5e06"];

export function IncomeSources({
  transactions,
  rates,
  displayCurrency,
}: IncomeSourcesProps) {
  const { format } = useCurrency();

  const incomeSources = getIncomeSources(transactions, displayCurrency, rates);
  const hasData = incomeSources.length > 0;
  const totalIncome = incomeSources.reduce((sum, s) => sum + s.amount, 0);

  // Prepare chart data
  const chartData = incomeSources.slice(0, 5).map((source, index) => ({
    name: source.source,
    value: source.amount,
    color: COLORS[index % COLORS.length],
  }));

  if (!hasData) {
    return (
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <Wallet size={18} className="text-accent-green" />
          <h3 className="text-lg font-medium text-white">Income Sources</h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/40 text-center">
            No income data available
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-[32px] p-6 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Wallet size={18} className="text-accent-green" />
        <h3 className="text-lg font-medium text-white">Income Sources</h3>
      </div>

      <div className="flex gap-4 items-center mb-4">
        {/* Mini Pie Chart */}
        <div className="w-20 h-20 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={20}
                outerRadius={35}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Total */}
        <div>
          <p className="text-sm text-white/60">Total Income</p>
          <p className="text-2xl font-bold text-accent-green">
            {format(totalIncome)}
          </p>
          <p className="text-xs text-white/40">
            {incomeSources.length} source{incomeSources.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Source List */}
      <div className="space-y-2">
        {incomeSources.slice(0, 4).map((source, index) => (
          <div key={source.source} className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="text-sm text-white truncate flex-1">
              {source.source}
            </span>
            <span className="text-sm font-medium text-accent-green shrink-0">
              {format(source.amount)}
            </span>
            <span className="text-xs text-white/40 w-10 text-right">
              {source.percentage.toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
