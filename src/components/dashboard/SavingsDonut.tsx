import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { PiggyBank, Pencil, Trash2 } from "lucide-react";

import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useCurrency } from "../../context/CurrencyContext";
import { getBalanceForMonth } from "../../hooks/useAccounts";
import { CURRENCIES, type Account, type Currency } from "../../types";

interface SavingsDonutProps {
  accounts: Account[];
  selectedMonth: number; // 0-11
  selectedYear: number;
  onUpdateAccountBalance?: (id: string, balance: number) => void;
  onUpdateAccountName?: (id: string, name: string) => void;
  onDeleteAccount?: (id: string) => void;
  onAddAccount?: (data: {
    name: string;
    amount: number;
    currency: Currency;
  }) => void;
}

const COLORS = ["#FFFFFF", "#CCCCCC", "#999999", "#666666"];

export function SavingsDonut({
  accounts,
  selectedMonth,
  selectedYear,
  onUpdateAccountBalance,
  onUpdateAccountName,
  onDeleteAccount,
  onAddAccount,
}: SavingsDonutProps) {
  const { convert, format, displayCurrency } = useCurrency();
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingBalance, setEditingBalance] = useState<number>(0);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAccountData, setNewAccountData] = useState({
    name: "",
    amount: "",
    currency: "USD" as Currency,
  });

  // Get balances for the selected month
  const accountsWithMonthBalance = accounts.map((account) => ({
    ...account,
    monthBalance: getBalanceForMonth(account, selectedMonth, selectedYear),
  }));

  const chartData = accountsWithMonthBalance.map((account, index) => ({
    name: account.name,
    value: convert(account.monthBalance, account.currency),
    color: COLORS[index % COLORS.length],
  }));

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  const handleAccountClick = (account: Account) => {
    const monthBalance = getBalanceForMonth(
      account,
      selectedMonth,
      selectedYear,
    );
    setEditingAccount(account);
    setEditingBalance(monthBalance);
    setEditName(account.name);
    setEditAmount(monthBalance.toString());
  };

  const handleSave = () => {
    if (editingAccount) {
      const newBalance = parseFloat(editAmount);

      // Update name if changed
      if (editName.trim() !== editingAccount.name && onUpdateAccountName) {
        onUpdateAccountName(editingAccount.id, editName.trim());
      }

      // Update balance if changed
      if (
        !isNaN(newBalance) &&
        newBalance >= 0 &&
        newBalance !== editingBalance &&
        onUpdateAccountBalance
      ) {
        onUpdateAccountBalance(editingAccount.id, newBalance);
      }
    }
    setEditingAccount(null);
    setEditName("");
    setEditAmount("");
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (editingAccount && onDeleteAccount) {
      onDeleteAccount(editingAccount.id);
    }
    setShowDeleteConfirm(false);
    setEditingAccount(null);
    setEditName("");
    setEditAmount("");
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const handleCloseEditModal = () => {
    setEditingAccount(null);
    setEditName("");
    setEditAmount("");
    setShowDeleteConfirm(false);
  };

  const handleAddAccount = () => {
    console.log("handleAddAccount called", {
      onAddAccount: !!onAddAccount,
      name: newAccountData.name,
      amount: newAccountData.amount,
      currency: newAccountData.currency,
    });

    if (!onAddAccount) {
      console.error("onAddAccount prop is not provided");
      return;
    }

    if (!newAccountData.name.trim()) {
      console.error("Account name is empty");
      return;
    }

    if (!newAccountData.amount) {
      console.error("Account amount is empty");
      return;
    }

    const parsedAmount = parseFloat(newAccountData.amount);
    if (isNaN(parsedAmount)) {
      console.error("Invalid amount:", newAccountData.amount);
      return;
    }

    console.log("Calling onAddAccount with:", {
      name: newAccountData.name.trim(),
      amount: parsedAmount,
      currency: newAccountData.currency,
    });

    onAddAccount({
      name: newAccountData.name.trim(),
      amount: parsedAmount,
      currency: newAccountData.currency,
    });
    setShowAddModal(false);
    setNewAccountData({ name: "", amount: "", currency: "USD" });
  };

  return (
    <>
      <div className="bg-white/5 rounded-[32px] p-6 h-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-medium text-text-primary">Savings</h3>
          <button
            onClick={() => setShowAddModal(true)}
            className="text-base font-medium text-accent-green"
          >
            + add new
          </button>
        </div>

        <div className="relative h-[245px] mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={0}
                dataKey="value"
                stroke="none"
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke="none"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[28px] font-bold text-text-primary whitespace-nowrap">
              {format(total, displayCurrency, { compact: true })}
            </span>
            <span className="text-xs font-semibold text-text-secondary">
              {displayCurrency}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {accountsWithMonthBalance.map((account, index) => (
            <button
              key={account.id}
              onClick={() => handleAccountClick(account)}
              className="w-full flex items-center justify-between bg-bg-card px-5 py-6 rounded-[16px] hover:bg-white/[0.08] transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="text-lg font-medium text-text-primary">
                  {account.name}
                </span>
              </div>
              <span className="text-lg font-bold text-text-primary">
                {format(convert(account.monthBalance, account.currency))}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Edit Account Modal */}
      <Modal
        isOpen={editingAccount !== null && !showDeleteConfirm}
        onClose={handleCloseEditModal}
        size="md"
      >
        <div className="space-y-6">
          {/* Header with icon */}
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center">
              <Pencil size={28} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Edit Account</h2>
              <p className="text-base text-white/60">Update account details</p>
            </div>
          </div>

          <Input
            label="Account Name"
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="Account name"
          />

          <Input
            label="Balance"
            type="number"
            step="0.01"
            min="0"
            value={editAmount}
            onChange={(e) => setEditAmount(e.target.value)}
            placeholder="0.00"
          />

          <p className="text-sm text-white/40">
            Updating the balance will set this value for the current month and
            all future months.
          </p>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={handleSave}
              className="flex-1"
              size="lg"
            >
              Save
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteClick}
              className="flex-1"
              size="lg"
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={showDeleteConfirm} onClose={handleCancelDelete} size="sm">
        <div className="space-y-6">
          {/* Header with icon */}
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-accent-red/20 flex items-center justify-center">
              <Trash2 size={28} className="text-accent-red" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Delete Account</h2>
              <p className="text-base text-white/60">This cannot be undone</p>
            </div>
          </div>

          <p className="text-white/60 text-center py-4">
            Are you sure you want to delete{" "}
            <span className="text-white font-semibold">
              {editingAccount?.name}
            </span>
            ?
          </p>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={handleCancelDelete}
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

      {/* Add Account Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        size="md"
      >
        <div className="space-y-6">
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
            type="text"
            value={newAccountData.name}
            onChange={(e) =>
              setNewAccountData({ ...newAccountData, name: e.target.value })
            }
            placeholder="e.g., Emergency Fund"
          />

          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                label="Amount"
                type="number"
                step="0.01"
                min="0"
                value={newAccountData.amount}
                onChange={(e) =>
                  setNewAccountData({
                    ...newAccountData,
                    amount: e.target.value,
                  })
                }
                placeholder="0.00"
              />
            </div>
            <div className="w-28">
              <Select
                label="Currency"
                value={newAccountData.currency}
                onChange={(e) =>
                  setNewAccountData({
                    ...newAccountData,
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
              onClick={() => setShowAddModal(false)}
              className="flex-1"
              size="lg"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddAccount}
              disabled={!newAccountData.name.trim() || !newAccountData.amount}
              className="flex-1"
              size="lg"
            >
              Add
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
