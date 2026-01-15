import { useState, useEffect } from "react";
import { Receipt, Wallet } from "lucide-react";
import { Button, Input, Select, Modal } from "../ui";
import {
  CURRENCIES,
  type Currency,
  type TransactionType,
  type Account,
} from "../../types";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface TransactionFormProps {
  isOpen: boolean;
  onClose: () => void;
  type: TransactionType;
  accounts: Account[];
  selectedMonth: string;
  onSubmit: (data: {
    account_id: string;
    type: TransactionType;
    amount: number;
    currency: Currency;
    description: string;
    date: string;
  }) => Promise<void>;
}

// Helper to get default date for a given month
function getDefaultDateForMonth(monthName: string): string {
  const monthIndex = MONTHS.indexOf(monthName);
  const year = new Date().getFullYear();
  const today = new Date();

  // If selected month is current month, use today's date
  if (today.getMonth() === monthIndex && today.getFullYear() === year) {
    return today.toISOString().split("T")[0];
  }

  // Otherwise use the 1st of the selected month
  const date = new Date(year, monthIndex, 1);
  return date.toISOString().split("T")[0];
}

export function TransactionForm({
  isOpen,
  onClose,
  type,
  accounts,
  selectedMonth,
  onSubmit,
}: TransactionFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    account_id: "",
    amount: "",
    currency: "USD" as Currency,
    description: "",
    date: getDefaultDateForMonth(selectedMonth),
  });

  // Update date when modal opens or selected month changes
  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        date: getDefaultDateForMonth(selectedMonth),
        account_id: accounts[0]?.id || "",
      }));
    }
  }, [isOpen, selectedMonth, accounts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.amount) {
      setError("Please enter an amount.");
      return;
    }

    // Use first account if available, otherwise use a placeholder
    const accountId = accounts[0]?.id || "default";

    setLoading(true);
    try {
      await onSubmit({
        account_id: accountId,
        type,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        description: formData.description,
        date: formData.date,
      });
      onClose();
      setFormData({
        account_id: accounts[0]?.id || "",
        amount: "",
        currency: "USD",
        description: "",
        date: getDefaultDateForMonth(selectedMonth),
      });
    } catch (error) {
      console.error("Failed to add transaction:", error);
    } finally {
      setLoading(false);
    }
  };

  const isExpense = type === "expense";

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header with icon */}
        <div className="flex items-center gap-4 mb-2">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isExpense ? "bg-accent-red/20" : "bg-accent-green/20"}`}
          >
            {isExpense ? (
              <Receipt size={28} className="text-accent-red" />
            ) : (
              <Wallet size={28} className="text-accent-green" />
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">
              {isExpense ? "Add Expense" : "Add Income"}
            </h2>
            <p className="text-base text-white/60">
              {isExpense ? "Record a new expense" : "Record a new income"}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-accent-red/10 border border-accent-red/20 text-accent-red text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <div className="flex-1">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              placeholder="0.00"
              required
            />
          </div>
          <div className="w-28">
            <Select
              label="Currency"
              value={formData.currency}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  currency: e.target.value as Currency,
                })
              }
              options={CURRENCIES.map((c) => ({
                value: c.code,
                label: c.code,
              }))}
            />
          </div>
        </div>

        <Input
          label="Description"
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          placeholder="What was this for?"
        />

        <Input
          label="Date"
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
        />

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="flex-1"
            size="lg"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading} className="flex-1" size="lg">
            {loading ? "Adding..." : "Add"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
