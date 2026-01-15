import { useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { useCurrency } from "../../context/CurrencyContext";
import type { Subscription } from "../../types";

interface SubscriptionsProps {
  subscriptions: Subscription[];
  onViewAll: () => void;
  onEdit?: (subscription: Subscription) => void;
  onDelete?: (id: string) => void;
}

export function Subscriptions({
  subscriptions,
  onViewAll,
  onEdit,
  onDelete,
}: SubscriptionsProps) {
  const { convert, format } = useCurrency();
  const [selectedSubscription, setSelectedSubscription] =
    useState<Subscription | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const activeSubscriptions = subscriptions.filter((s) => s.is_active);
  const monthlyTotal = activeSubscriptions.reduce((sum, s) => {
    const monthly = s.billing_cycle === "yearly" ? s.amount / 12 : s.amount;
    return sum + convert(monthly, s.currency);
  }, 0);

  // Show all 4 if exactly 4 or fewer, otherwise show 3 + "+X more"
  const showAllFour = activeSubscriptions.length <= 4;
  const displaySubscriptions = showAllFour
    ? activeSubscriptions.slice(0, 4)
    : activeSubscriptions.slice(0, 3);
  const remainingSubscriptions = showAllFour
    ? []
    : activeSubscriptions.slice(3);
  const remainingCount = remainingSubscriptions.length;
  const remainingTotal = remainingSubscriptions.reduce((sum, s) => {
    const monthly = s.billing_cycle === "yearly" ? s.amount / 12 : s.amount;
    return sum + convert(monthly, s.currency);
  }, 0);

  const handleSubscriptionClick = (sub: Subscription) => {
    setSelectedSubscription(sub);
  };

  const handleEdit = () => {
    if (selectedSubscription && onEdit) {
      onEdit(selectedSubscription);
    }
    setSelectedSubscription(null);
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (selectedSubscription && onDelete) {
      onDelete(selectedSubscription.id);
    }
    setShowDeleteConfirm(false);
    setSelectedSubscription(null);
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const handleCloseModal = () => {
    setSelectedSubscription(null);
    setShowDeleteConfirm(false);
  };

  return (
    <>
      <div className="bg-white/5 rounded-[24px] p-5 h-full">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-base font-medium text-text-primary">
            Subscriptions · {format(monthlyTotal)}
          </h3>
          <button
            onClick={onViewAll}
            className="text-base font-medium text-accent-green"
          >
            + add new
          </button>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {displaySubscriptions.map((sub) => (
            <button
              key={sub.id}
              onClick={() => handleSubscriptionClick(sub)}
              className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
            >
              <div className="w-12 h-12 rounded-[12px] bg-bg-card flex items-center justify-center overflow-hidden">
                {sub.icon_url ? (
                  <img
                    src={sub.icon_url}
                    alt={sub.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-bold text-text-primary">
                    {sub.name.charAt(0)}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-base font-bold text-text-primary">
                  {sub.name}
                </span>
                <span className="text-base text-text-secondary opacity-60">
                  {format(convert(sub.amount, sub.currency))}/
                  {sub.billing_cycle === "yearly" ? "year" : "month"}
                </span>
              </div>
            </button>
          ))}

          {/* "+X more" indicator */}
          {remainingCount > 0 && (
            <div
              className="relative flex items-center gap-3 text-left"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
            >
              <button
                onClick={() => setShowTooltip(!showTooltip)}
                className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity"
              >
                <div className="w-12 h-12 rounded-[12px] bg-bg-card flex items-center justify-center">
                  <span className="text-base font-bold text-text-primary">
                    +{remainingCount}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-base font-bold text-text-primary">
                    {remainingCount} more
                  </span>
                  <span className="text-base text-text-secondary opacity-60">
                    {format(remainingTotal)}/month
                  </span>
                </div>
              </button>

              {/* Tooltip */}
              {showTooltip && (
                <div className="absolute bottom-full left-0 pb-2 z-50">
                  <div className="bg-[#2A2A2A] rounded-[16px] p-3 shadow-lg min-w-[200px]">
                    <div className="space-y-3">
                      {remainingSubscriptions.map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => {
                            handleSubscriptionClick(sub);
                            setShowTooltip(false);
                          }}
                          className="flex items-center gap-3 text-left w-full hover:opacity-80 transition-opacity"
                        >
                          <div className="w-8 h-8 rounded-[8px] bg-bg-primary flex items-center justify-center overflow-hidden shrink-0">
                            {sub.icon_url ? (
                              <img
                                src={sub.icon_url}
                                alt={sub.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-bold text-text-primary">
                                {sub.name.charAt(0)}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-text-primary">
                              {sub.name}
                            </span>
                            <span className="text-xs text-text-secondary">
                              {format(convert(sub.amount, sub.currency))}/
                              {sub.billing_cycle === "yearly"
                                ? "year"
                                : "month"}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {displaySubscriptions.length === 0 && remainingCount === 0 && (
          <p className="text-text-secondary text-center py-4">
            No active subscriptions
          </p>
        )}
      </div>

      {/* Subscription Actions Modal */}
      <Modal
        isOpen={selectedSubscription !== null && !showDeleteConfirm}
        onClose={handleCloseModal}
        title={selectedSubscription?.name || "Subscription"}
      >
        <div className="space-y-4">
          <div className="text-center py-4">
            <div className="w-16 h-16 mx-auto rounded-[16px] bg-bg-card flex items-center justify-center overflow-hidden mb-4">
              {selectedSubscription?.icon_url ? (
                <img
                  src={selectedSubscription.icon_url}
                  alt={selectedSubscription.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-bold text-text-primary">
                  {selectedSubscription?.name.charAt(0)}
                </span>
              )}
            </div>
            <p className="text-2xl font-bold text-text-primary">
              {selectedSubscription &&
                format(
                  convert(
                    selectedSubscription.amount,
                    selectedSubscription.currency,
                  ),
                )}
              <span className="text-base text-text-secondary font-normal">
                /
                {selectedSubscription?.billing_cycle === "yearly"
                  ? "year"
                  : "month"}
              </span>
            </p>
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleEdit} className="flex-1">
              Edit
            </Button>
            <Button
              variant="secondary"
              onClick={handleDeleteClick}
              className="flex-1 !text-accent-red"
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={handleCancelDelete}
        title="Delete Subscription"
      >
        <div className="space-y-4">
          <p className="text-text-secondary text-center">
            Are you sure you want to delete{" "}
            <span className="text-text-primary font-semibold">
              {selectedSubscription?.name}
            </span>
            ? This action cannot be undone.
          </p>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={handleCancelDelete}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              className="flex-1 !bg-accent-red"
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
