import { useState } from "react";
import { FileText, ArrowDownLeft } from "lucide-react";
import { Button, Input, Select, Modal } from "../ui";
import { CURRENCIES, type Currency, type PendingItemType } from "../../types";

interface PendingItemFormProps {
  isOpen: boolean;
  onClose: () => void;
  type: PendingItemType;
  onSubmit: (data: {
    type: PendingItemType;
    name: string;
    amount: number;
    currency: Currency;
    due_date: string;
  }) => Promise<void>;
}

export function PendingItemForm({
  isOpen,
  onClose,
  type,
  onSubmit,
}: PendingItemFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    amount: "",
    currency: "USD" as Currency,
    due_date: new Date().toISOString().split("T")[0],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.amount) return;

    setLoading(true);
    try {
      await onSubmit({
        type,
        name: formData.name,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        due_date: formData.due_date,
      });
      onClose();
      setFormData({
        name: "",
        amount: "",
        currency: "USD",
        due_date: new Date().toISOString().split("T")[0],
      });
    } catch (error) {
      console.error("Failed to add pending item:", error);
    } finally {
      setLoading(false);
    }
  };

  const isBill = type === "bill";

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header with icon */}
        <div className="flex items-center gap-4 mb-2">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isBill ? "bg-accent-red/20" : "bg-accent-green/20"}`}
          >
            {isBill ? (
              <FileText size={28} className="text-accent-red" />
            ) : (
              <ArrowDownLeft size={28} className="text-accent-green" />
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">
              {isBill ? "Add Pending Bill" : "Add Pending Incoming"}
            </h2>
            <p className="text-base text-white/60">
              {isBill ? "Track an upcoming payment" : "Track expected income"}
            </p>
          </div>
        </div>

        <Input
          label="Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder={
            isBill ? "e.g., Electricity bill" : "e.g., Client payment"
          }
          required
        />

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
          label="Due Date"
          type="date"
          value={formData.due_date}
          onChange={(e) =>
            setFormData({ ...formData, due_date: e.target.value })
          }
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
