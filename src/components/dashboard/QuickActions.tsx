import { Receipt, Banknote } from "lucide-react";
import { Card } from "../ui/Card";

interface QuickActionsProps {
  onAddExpense: () => void;
  onAddIncome: () => void;
}

const actions = [
  { key: "expense", label: "Add expenses", icon: Receipt },
  { key: "income", label: "Add income", icon: Banknote },
];

export function QuickActions({ onAddExpense, onAddIncome }: QuickActionsProps) {
  const handlers: Record<string, () => void> = {
    expense: onAddExpense,
    income: onAddIncome,
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
      {actions.map(({ key, label, icon: Icon }) => (
        <Card
          key={key}
          size="lg"
          className="shrink-0 w-[180px] md:w-[224px] p-5"
          onClick={handlers[key]}
        >
          <div className="flex flex-col gap-8">
            <div className="w-11 h-11 rounded-full bg-bg-card flex items-center justify-center">
              <Icon size={24} className="text-text-primary" />
            </div>
            <p className="text-base font-medium text-text-primary">{label}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
