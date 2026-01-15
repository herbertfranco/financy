import { useState } from "react";
import { Modal } from "../ui/Modal";

interface WealthScoreProps {
  score: number;
  label: string;
  change: number;
  isEmpty: boolean;
  income?: number;
  expenses?: number;
}

export function WealthScore({
  score,
  label,
  change,
  isEmpty,
  income = 0,
  expenses = 0,
}: WealthScoreProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const isPositive = change >= 0;

  const spendingRatio = income > 0 ? (expenses / income) * 100 : 0;
  const savingsRatio = income > 0 ? ((income - expenses) / income) * 100 : 0;

  const getScoreColor = () => {
    if (score >= 7) return "text-accent-green";
    if (score >= 5) return "text-yellow-400";
    if (score >= 3) return "text-orange-400";
    return "text-accent-red";
  };

  return (
    <>
      <div
        className="bg-white/5 rounded-[24px] p-5 h-full flex flex-col cursor-pointer hover:bg-white/[0.08] transition-colors"
        onClick={() => !isEmpty && setShowBreakdown(true)}
      >
        <div className="flex items-center justify-between mb-auto">
          <h3 className="text-base font-medium text-text-primary">
            Wealth score
          </h3>
          {!isEmpty && (
            <span
              className={`text-base font-semibold ${isPositive ? "text-accent-green" : "text-accent-red"}`}
            >
              {isPositive ? "+" : ""}
              {change}%
            </span>
          )}
        </div>

        <div className="mt-auto">
          {isEmpty ? (
            <span className="text-sm text-text-secondary">
              Waiting data to calculate your wealth score
            </span>
          ) : (
            <>
              <span className="text-[32px] font-extrabold text-white/95 block">
                {score.toFixed(1)}
              </span>
              <span className="text-base text-text-secondary opacity-60">
                {label}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Breakdown Modal */}
      <Modal
        isOpen={showBreakdown}
        onClose={() => setShowBreakdown(false)}
        title="Wealth Score Breakdown"
      >
        <div className="space-y-6">
          {/* Score Display */}
          <div className="text-center py-4">
            <span className={`text-[72px] font-extrabold ${getScoreColor()}`}>
              {score.toFixed(1)}
            </span>
            <p className="text-xl text-text-secondary">{label}</p>
          </div>

          {/* Breakdown Details */}
          <div className="space-y-4">
            <div className="bg-bg-card rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-text-secondary">Spending Ratio</span>
                <span className="text-text-primary font-semibold">
                  {spendingRatio.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-bg-primary rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${spendingRatio > 80 ? "bg-accent-red" : spendingRatio > 40 ? "bg-yellow-400" : "bg-accent-green"}`}
                  style={{ width: `${Math.min(spendingRatio, 100)}%` }}
                />
              </div>
            </div>

            <div className="bg-bg-card rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-text-secondary">Savings Ratio</span>
                <span className="text-text-primary font-semibold">
                  {Math.max(0, savingsRatio).toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-bg-primary rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${savingsRatio >= 70 ? "bg-accent-green" : savingsRatio >= 30 ? "bg-yellow-400" : "bg-accent-red"}`}
                  style={{
                    width: `${Math.max(0, Math.min(savingsRatio, 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Score Legend */}
          <div className="bg-bg-card rounded-xl p-4 space-y-2">
            <h4 className="text-sm font-medium text-text-secondary mb-3">
              Score Guide
            </h4>
            <div className="flex justify-between text-sm">
              <span className="text-accent-green">● Excellent (7-10)</span>
              <span className="text-text-muted">&lt;30% spending</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-accent-green">● Very good (6-7)</span>
              <span className="text-text-muted">30-40% spending</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-yellow-400">● Good (3-5)</span>
              <span className="text-text-muted">40-80% spending</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-orange-400">● Not good (1-3)</span>
              <span className="text-text-muted">80-100% spending</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-accent-red">● Unhealthy (0)</span>
              <span className="text-text-muted">&gt;100% spending</span>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
