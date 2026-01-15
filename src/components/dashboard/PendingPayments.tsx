import { Checkbox } from "../ui/Checkbox";
import { useCurrency } from "../../context/CurrencyContext";
import type { PendingItem } from "../../types";

interface PendingPaymentsProps {
  items: PendingItem[];
  onToggle: (id: string, completed: boolean) => void;
  onAddNew: () => void;
}

export function PendingPayments({
  items,
  onToggle,
  onAddNew,
}: PendingPaymentsProps) {
  const { convert, format } = useCurrency();

  // Show only bills (not completed)
  const displayItems = items.filter(
    (item) => item.type === "bill" && !item.is_completed,
  );

  return (
    <div className="bg-white/5 rounded-[24px] p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-medium text-white">Pending payments</h3>
        <button
          onClick={onAddNew}
          className="text-base font-medium text-accent-green"
        >
          + add new
        </button>
      </div>

      <div
        className="flex-1 overflow-y-auto space-y-1 scrollbar-hide"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {displayItems.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between bg-white/5 px-3 py-4 rounded-[12px]"
          >
            <div className="flex items-center gap-2">
              <Checkbox
                checked={item.is_completed}
                onChange={(checked) => onToggle(item.id, checked)}
              />
              <span
                className={`text-base ${item.is_completed ? "line-through text-text-secondary" : "text-white"}`}
              >
                {item.name}
              </span>
            </div>
            <span className="text-base font-bold text-white">
              {format(convert(item.amount, item.currency))}
            </span>
          </div>
        ))}

        {displayItems.length === 0 && (
          <p className="text-text-secondary text-center py-4">
            No pending payments
          </p>
        )}
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
