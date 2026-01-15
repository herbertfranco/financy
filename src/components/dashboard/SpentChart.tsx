import { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Eye, Trash2, Receipt, Check } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { useCurrency } from "../../context/CurrencyContext";
import type { Transaction } from "../../types";

interface SpentChartProps {
  data: {
    day: number;
    amount: number;
    week: string;
    transactionCount: number;
  }[];
  total: number;
  transactions?: Transaction[];
  selectedMonth?: string;
  onDeleteTransaction?: (id: string) => void;
  onDeleteTransactions?: (ids: string[]) => void;
}

export function SpentChart({
  data,
  total,
  transactions = [],
  onDeleteTransaction,
  onDeleteTransactions,
}: SpentChartProps) {
  const { format, convert } = useCurrency();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Filter only expense transactions
  const expenseTransactions = transactions.filter((t) => t.type === "expense");

  // Create cumulative data for the area chart
  const cumulativeData = data.reduce(
    (acc, item, index) => {
      const prevAmount = index > 0 ? acc[index - 1].cumulative : 0;
      acc.push({
        ...item,
        cumulative: prevAmount + item.amount,
      });
      return acc;
    },
    [] as {
      day: number;
      amount: number;
      week: string;
      transactionCount: number;
      cumulative: number;
    }[],
  );

  const handleToggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === expenseTransactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(expenseTransactions.map((t) => t.id)));
    }
  };

  const handleDeleteSingle = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteConfirm(true);
  };

  const handleDeleteSelected = () => {
    setDeleteTargetId(null);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (deleteTargetId) {
      onDeleteTransaction?.(deleteTargetId);
    } else if (selectedIds.size > 0) {
      onDeleteTransactions?.(Array.from(selectedIds));
      setSelectedIds(new Set());
      setIsSelectionMode(false);
    }
    setShowDeleteConfirm(false);
    setDeleteTargetId(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  };

  const handleCancelSelection = () => {
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  };

  return (
    <>
      <div className="bg-white/5 rounded-[32px] p-6 h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-base font-medium text-text-primary">
            Total spent
          </h3>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 text-base font-medium text-accent-green"
          >
            <Eye size={16} />
            View more
          </button>
        </div>

        <p className="text-[40px] font-extrabold text-white">{format(total)}</p>

        <div className="flex-1" />

        <div
          className="h-[160px] w-full -mx-6 -mb-6 px-6"
          style={{ width: "calc(100% + 48px)" }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulativeData}>
              <defs>
                <linearGradient id="spentGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.3)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "rgba(255,255,255,0.25)", fontSize: 12 }}
                ticks={[7, 14, 21, 28]}
                tickFormatter={(value) => `${Math.ceil(value / 7)} Week`}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1a1a1a",
                  border: "none",
                  borderRadius: "8px",
                  color: "#fff",
                }}
                formatter={(value, _name, props) => {
                  const txCount = props.payload?.transactionCount || 0;
                  return [
                    `${format(value as number)} (${txCount} transaction${txCount !== 1 ? "s" : ""})`,
                    "Spent",
                  ];
                }}
                labelFormatter={(day) => `Day ${day}`}
              />
              <Area
                type="natural"
                dataKey="cumulative"
                stroke="#ffffff"
                strokeWidth={2}
                fill="url(#spentGradient)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* View All Expenses Modal */}
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} size="md">
        <div className="space-y-6">
          {/* Header with icon */}
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-accent-red/20 flex items-center justify-center">
              <Receipt size={28} className="text-accent-red" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">All Expenses</h2>
              <p className="text-base text-white/60">
                {expenseTransactions.length} transaction
                {expenseTransactions.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {/* Selection controls */}
          {expenseTransactions.length > 0 && (
            <div className="flex items-center justify-between">
              {isSelectionMode ? (
                <>
                  <button
                    onClick={handleSelectAll}
                    className="flex items-center gap-2 px-4 py-3 bg-white/5 rounded-full"
                  >
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                        selectedIds.size === expenseTransactions.length
                          ? "bg-accent-green border-accent-green"
                          : "border-white/20 bg-white/10"
                      }`}
                    >
                      {selectedIds.size === expenseTransactions.length && (
                        <Check size={12} className="text-[#163300]" />
                      )}
                    </div>
                    <span className="text-base font-medium text-white">
                      {selectedIds.size} Selected
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    {selectedIds.size > 0 && (
                      <Button
                        variant="danger"
                        onClick={handleDeleteSelected}
                        size="sm"
                      >
                        <Trash2 size={16} />
                        Delete
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      onClick={handleCancelSelection}
                      size="sm"
                    >
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-base text-white/60">
                    View all your expenses
                  </span>
                  <button
                    onClick={() => setIsSelectionMode(true)}
                    className="text-base font-medium text-accent-green"
                  >
                    Select
                  </button>
                </>
              )}
            </div>
          )}

          {/* Transactions list */}
          <div
            className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {expenseTransactions.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <Receipt size={32} className="text-white/40" />
                </div>
                <p className="text-white/60">No expenses recorded</p>
              </div>
            ) : (
              expenseTransactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-3 px-4 py-5 border border-white/10 rounded-xl hover:bg-white/5 transition-colors"
                >
                  {isSelectionMode && (
                    <button
                      onClick={() => handleToggleSelect(t.id)}
                      className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                        selectedIds.has(t.id)
                          ? "bg-accent-green border-accent-green"
                          : "border-white/20 bg-white/10"
                      }`}
                    >
                      {selectedIds.has(t.id) && (
                        <Check size={12} className="text-[#163300]" />
                      )}
                    </button>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-base text-white truncate">
                      {t.description || "Expense"}
                    </p>
                    <p className="text-sm text-white/40">
                      {new Date(t.date).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="text-base font-bold text-accent-red whitespace-nowrap">
                    -{format(convert(t.amount, t.currency))}
                  </p>
                  {!isSelectionMode && (
                    <button
                      onClick={() => handleDeleteSingle(t.id)}
                      className="p-2 hover:bg-white/10 rounded-full transition-colors"
                    >
                      <Trash2
                        size={16}
                        className="text-white/40 hover:text-accent-red"
                      />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setDeleteTargetId(null);
        }}
        size="sm"
      >
        <div className="space-y-6">
          {/* Header with icon */}
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-accent-red/20 flex items-center justify-center">
              <Trash2 size={28} className="text-accent-red" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">
                Delete Transaction
                {!deleteTargetId && selectedIds.size > 1 ? "s" : ""}
              </h2>
              <p className="text-base text-white/60">This cannot be undone</p>
            </div>
          </div>

          <p className="text-white/60 text-center py-4">
            {deleteTargetId
              ? "Are you sure you want to delete this transaction?"
              : `Are you sure you want to delete ${selectedIds.size} transaction${selectedIds.size !== 1 ? "s" : ""}?`}
          </p>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteConfirm(false);
                setDeleteTargetId(null);
              }}
              className="flex-1"
              size="lg"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmDelete}
              className="flex-1"
              size="lg"
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
