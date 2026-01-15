import { useCurrency } from "../../context/CurrencyContext";

interface ExpectedSavingsProps {
  projectedAmount: number;
  targetYear: string;
  change: number;
}

export function ExpectedSavings({
  projectedAmount,
  targetYear,
  change,
}: ExpectedSavingsProps) {
  const { format } = useCurrency();
  const isPositive = change >= 0;

  return (
    <div className="bg-white/5 rounded-[24px] p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-auto">
        <h3 className="text-base font-medium text-text-primary">
          Expected savings
        </h3>
        <span
          className={`text-base font-semibold ${isPositive ? "text-accent-green" : "text-accent-red"}`}
        >
          {isPositive ? "+" : ""}
          {change}%
        </span>
      </div>

      <div className="mt-auto min-w-0 overflow-hidden">
        <span className="text-[32px] font-extrabold text-white/95 block truncate">
          {format(projectedAmount, undefined, { compact: true })}
        </span>
        <span className="text-base text-text-secondary opacity-60">
          by {targetYear}
        </span>
      </div>
    </div>
  );
}
