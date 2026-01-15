import { useState } from "react";
import { PiggyBank } from "lucide-react";
import { Button, Input, Select, Modal } from "../ui";
import { CURRENCIES, type Currency, type AccountType } from "../../types";

interface AccountFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    type: AccountType;
    currency: Currency;
    balance: number;
  }) => Promise<void>;
}

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "savings", label: "Savings" },
  { value: "checking", label: "Checking" },
  { value: "crypto", label: "Crypto" },
  { value: "investment", label: "Investment" },
];

export function AccountForm({ isOpen, onClose, onSubmit }: AccountFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: "savings" as AccountType,
    currency: "USD" as Currency,
    balance: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name,
        type: formData.type,
        currency: formData.currency,
        balance: parseFloat(formData.balance) || 0,
      });
      onClose();
      setFormData({
        name: "",
        type: "savings",
        currency: "USD",
        balance: "",
      });
    } catch (error) {
      console.error("Failed to add account:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header with icon */}
        <div className="flex items-center gap-4 mb-2">
          <div className="w-14 h-14 rounded-2xl bg-accent-green/20 flex items-center justify-center">
            <PiggyBank size={28} className="text-accent-green" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Add Account</h2>
            <p className="text-base text-white/60">
              Create a new savings account
            </p>
          </div>
        </div>

        <Input
          label="Account Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Emergency Fund"
          required
        />

        <Select
          label="Account Type"
          value={formData.type}
          onChange={(e) =>
            setFormData({ ...formData, type: e.target.value as AccountType })
          }
          options={ACCOUNT_TYPES}
        />

        <div className="flex gap-3">
          <div className="flex-1">
            <Input
              label="Initial Balance"
              type="number"
              step="0.01"
              min="0"
              value={formData.balance}
              onChange={(e) =>
                setFormData({ ...formData, balance: e.target.value })
              }
              placeholder="0.00"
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
