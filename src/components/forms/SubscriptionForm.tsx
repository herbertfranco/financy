import { useState, useEffect } from "react";
import { CreditCard, Pencil } from "lucide-react";
import { Button, Input, Select, Modal } from "../ui";
import {
  CURRENCIES,
  type Currency,
  type BillingCycle,
  type Subscription,
} from "../../types";

interface SubscriptionFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    amount: number;
    currency: Currency;
    billing_cycle: BillingCycle;
    next_billing_date: string;
    icon_url: string | null;
  }) => Promise<void>;
  editingSubscription?: Subscription | null;
}

const BILLING_CYCLES: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export function SubscriptionForm({
  isOpen,
  onClose,
  onSubmit,
  editingSubscription,
}: SubscriptionFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    amount: "",
    currency: "USD" as Currency,
    billing_cycle: "monthly" as BillingCycle,
    next_billing_date: new Date().toISOString().split("T")[0],
    icon_url: "",
  });

  const isEditing = !!editingSubscription;

  // Populate form when editing
  useEffect(() => {
    if (editingSubscription) {
      setFormData({
        name: editingSubscription.name,
        amount: editingSubscription.amount.toString(),
        currency: editingSubscription.currency,
        billing_cycle: editingSubscription.billing_cycle,
        next_billing_date: editingSubscription.next_billing_date,
        icon_url: editingSubscription.icon_url || "",
      });
    } else {
      setFormData({
        name: "",
        amount: "",
        currency: "USD",
        billing_cycle: "monthly",
        next_billing_date: new Date().toISOString().split("T")[0],
        icon_url: "",
      });
    }
  }, [editingSubscription, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.amount) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        billing_cycle: formData.billing_cycle,
        next_billing_date: formData.next_billing_date,
        icon_url: formData.icon_url || null,
      });
      onClose();
      setFormData({
        name: "",
        amount: "",
        currency: "USD",
        billing_cycle: "monthly",
        next_billing_date: new Date().toISOString().split("T")[0],
        icon_url: "",
      });
    } catch (error) {
      console.error("Failed to save subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header with icon */}
        <div className="flex items-center gap-4 mb-2">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isEditing ? "bg-white/10" : "bg-accent-green/20"}`}
          >
            {isEditing ? (
              <Pencil size={28} className="text-white" />
            ) : (
              <CreditCard size={28} className="text-accent-green" />
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">
              {isEditing ? "Edit Subscription" : "Add Subscription"}
            </h2>
            <p className="text-base text-white/60">
              {isEditing
                ? "Update subscription details"
                : "Track a recurring payment"}
            </p>
          </div>
        </div>

        <Input
          label="Service Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Netflix, Spotify"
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

        <Select
          label="Billing Cycle"
          value={formData.billing_cycle}
          onChange={(e) =>
            setFormData({
              ...formData,
              billing_cycle: e.target.value as BillingCycle,
            })
          }
          options={BILLING_CYCLES}
        />

        <Input
          label="Next Billing Date"
          type="date"
          value={formData.next_billing_date}
          onChange={(e) =>
            setFormData({ ...formData, next_billing_date: e.target.value })
          }
        />

        <Input
          label="Icon URL (optional)"
          type="url"
          value={formData.icon_url}
          onChange={(e) =>
            setFormData({ ...formData, icon_url: e.target.value })
          }
          placeholder="https://..."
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
            {loading ? "Saving..." : isEditing ? "Save" : "Add"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
