import { useState, useMemo, useEffect } from "react";
import {
  X,
  Check,
  ArrowRightLeft,
  Receipt,
  Ban,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useCurrency } from "../../context/CurrencyContext";
import type { Currency, WiseParseResult } from "../../types";

// Bank logos - inline SVGs
const WiseLogo = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full">
    <rect width="100" height="100" fill="#9fe870" rx="12" />
    <text
      x="50"
      y="58"
      textAnchor="middle"
      fill="#163300"
      fontSize="24"
      fontWeight="bold"
      fontFamily="sans-serif"
    >
      Wise
    </text>
  </svg>
);

const WioLogo = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full">
    <rect width="100" height="100" fill="#6100ff" rx="12" />
    <text
      x="50"
      y="62"
      textAnchor="middle"
      fill="white"
      fontSize="28"
      fontWeight="bold"
      fontFamily="sans-serif"
    >
      Wio
    </text>
  </svg>
);

interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  type: "income" | "expense";
}

interface ImportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: ParsedTransaction[];
  format: "wise" | "mashreq" | "unknown";
  onImport: (transactions: ParsedTransaction[]) => void;
}

// Props for advanced Wise import modal
interface WiseImportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  parseResult: WiseParseResult;
  onImport: (transactions: ParsedTransaction[], includeFees: boolean) => void;
}

export function ImportPreviewModal({
  isOpen,
  onClose,
  transactions,
  format,
  onImport,
}: ImportPreviewModalProps) {
  const { format: formatCurrency, convert } = useCurrency();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Reset selection when transactions change
  useEffect(() => {
    setSelectedIds(new Set(transactions.map((_, index) => index)));
  }, [transactions]);

  // Calculate totals based on selected transactions
  const { totalSpent, totalIncome, selectedCount } = useMemo(() => {
    let spent = 0;
    let income = 0;
    let count = 0;

    transactions.forEach((t, index) => {
      if (selectedIds.has(index)) {
        count++;
        const convertedAmount = convert(t.amount, t.currency);
        if (t.type === "expense") {
          spent += convertedAmount;
        } else {
          income += convertedAmount;
        }
      }
    });

    return { totalSpent: spent, totalIncome: income, selectedCount: count };
  }, [transactions, selectedIds, convert]);

  const handleToggle = (index: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === transactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map((_, index) => index)));
    }
  };

  const handleImport = () => {
    const selectedTransactions = transactions.filter((_, index) =>
      selectedIds.has(index),
    );
    onImport(selectedTransactions);
  };

  const getBankName = () => {
    switch (format) {
      case "wise":
        return "Wise";
      case "mashreq":
        return "Wio";
      default:
        return "Bank";
    }
  };

  const renderBankLogo = () => {
    switch (format) {
      case "wise":
        return <WiseLogo />;
      case "mashreq":
        return <WioLogo />;
      default:
        return (
          <div className="w-full h-full bg-white/10 rounded-[12px] flex items-center justify-center">
            <span className="text-white font-bold text-xl">
              {getBankName().charAt(0)}
            </span>
          </div>
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-[#171718] border border-white/5 rounded-[40px] w-[521px] max-h-[702px] overflow-hidden flex flex-col">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-[31px] top-[31px] bg-white/5 p-4 rounded-full hover:bg-white/10 transition-colors z-10"
        >
          <X size={16} className="text-white" />
        </button>

        {/* Header with bank info */}
        <div className="flex items-center gap-4 px-[31px] pt-[31px]">
          <div className="w-14 h-14 rounded-[12px] overflow-hidden">
            {renderBankLogo()}
          </div>
          <div className="flex flex-col gap-[7px]">
            <p className="text-white font-bold text-2xl">{getBankName()}</p>
            <p className="text-white/60 text-base">
              {transactions.length} Transactions
            </p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="flex gap-[11px] px-[31px] pt-[16px]">
          <div className="flex-1 bg-[#1d1e20] rounded-[16px] px-4 py-5">
            <p className="text-white/60 text-base mb-4">Total spend</p>
            <p className="text-[#fa5c5c] font-bold text-[28px]">
              {formatCurrency(totalSpent)}
            </p>
          </div>
          <div className="flex-1 bg-[#1d1e20] rounded-[16px] px-4 py-5">
            <p className="text-white/60 text-base mb-4">Total income</p>
            <p className="text-accent-green font-bold text-[28px]">
              {formatCurrency(totalIncome)}
            </p>
          </div>
        </div>

        {/* Select all button */}
        <div className="px-[31px] pt-[24px]">
          <button
            onClick={handleSelectAll}
            className="flex items-center gap-2.5 bg-white/5 px-4 py-[18px] rounded-full hover:bg-white/10 transition-colors"
          >
            <div
              className={`w-4 h-4 rounded-[4px] border-[0.5px] border-white/20 flex items-center justify-center overflow-hidden ${
                selectedIds.size === transactions.length
                  ? "bg-accent-green"
                  : "bg-white/10"
              }`}
            >
              {selectedIds.size === transactions.length && (
                <Check size={12} className="text-[#163300]" />
              )}
            </div>
            <span className="text-white font-medium text-base">
              {selectedCount} Selected
            </span>
          </button>
        </div>

        {/* Transactions list */}
        <div
          className="flex-1 overflow-y-auto px-[31px] pt-4 pb-[140px] scrollbar-hide"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <div className="flex flex-col gap-2">
            {transactions.map((transaction, index) => (
              <button
                key={index}
                onClick={() => handleToggle(index)}
                className="flex items-center justify-between px-4 py-5 border border-white/10 rounded-[12px] hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-4 h-4 rounded-[4px] border-[0.5px] border-white/20 flex items-center justify-center overflow-hidden ${
                      selectedIds.has(index) ? "bg-accent-green" : "bg-white/10"
                    }`}
                  >
                    {selectedIds.has(index) && (
                      <Check size={12} className="text-[#163300]" />
                    )}
                  </div>
                  <span className="text-white text-base text-left truncate max-w-[280px]">
                    {transaction.description}
                  </span>
                </div>
                <span
                  className={`font-bold text-base whitespace-nowrap ${
                    transaction.type === "expense"
                      ? "text-[#fa5c5c]"
                      : "text-accent-green"
                  }`}
                >
                  {transaction.type === "expense" ? "-" : "+"}
                  {formatCurrency(
                    convert(transaction.amount, transaction.currency),
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>

        <style>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        {/* Import button - fixed at bottom with gradient */}
        <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-[#171718] via-[#171718]/80 to-transparent">
          <button
            onClick={handleImport}
            disabled={selectedCount === 0}
            className="w-full h-16 bg-accent-green rounded-full flex items-center justify-center hover:bg-accent-green/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-[#1d3c06] font-extrabold text-lg">
              Import {selectedCount} transaction{selectedCount !== 1 ? "s" : ""}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// ADVANCED WISE IMPORT PREVIEW MODAL
// ============================================

export function WiseImportPreviewModal({
  isOpen,
  onClose,
  parseResult,
  onImport,
}: WiseImportPreviewModalProps) {
  const { format: formatCurrency, convert } = useCurrency();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [includeFees, setIncludeFees] = useState(true);
  const [showConversions, setShowConversions] = useState(false);
  const [showFees, setShowFees] = useState(false);

  const { transactions, conversions, fees, duplicatesRemoved, fileCount } =
    parseResult;

  // Reset selection when transactions change
  useEffect(() => {
    setSelectedIds(new Set(transactions.map((_, index) => index)));
  }, [transactions]);

  // Calculate totals based on selected transactions
  const { totalSpent, totalIncome, selectedCount, expenseCount, incomeCount } =
    useMemo(() => {
      let spent = 0;
      let income = 0;
      let count = 0;
      let expenses = 0;
      let incomes = 0;

      transactions.forEach((t, index) => {
        if (selectedIds.has(index)) {
          count++;
          const convertedAmount = convert(t.amount, t.currency);
          if (t.type === "expense") {
            spent += convertedAmount;
            expenses++;
          } else {
            income += convertedAmount;
            incomes++;
          }
        }
      });

      // Add fees if included
      if (includeFees) {
        fees.forEach((fee) => {
          spent += convert(fee.amount, fee.currency);
        });
      }

      return {
        totalSpent: spent,
        totalIncome: income,
        selectedCount: count,
        expenseCount: expenses,
        incomeCount: incomes,
      };
    }, [transactions, selectedIds, convert, includeFees, fees]);

  // Calculate total fees
  const totalFees = useMemo(() => {
    return fees.reduce(
      (sum, fee) => sum + convert(fee.amount, fee.currency),
      0,
    );
  }, [fees, convert]);

  const handleToggle = (index: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === transactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map((_, index) => index)));
    }
  };

  const handleImport = () => {
    const selectedTransactions = transactions.filter((_, index) =>
      selectedIds.has(index),
    );
    // Convert WiseParsedTransaction to ParsedTransaction
    const standardTransactions: ParsedTransaction[] = selectedTransactions.map(
      (t) => ({
        date: t.date,
        description: t.description,
        amount: t.amount,
        currency: t.currency,
        type: t.type,
      }),
    );
    onImport(standardTransactions, includeFees);
  };

  // Format currency with symbol for display
  const formatWithCurrency = (amount: number, currency: Currency) => {
    const symbols: Record<Currency, string> = {
      USD: "$",
      AED: "د.إ",
      BRL: "R$",
      THB: "฿",
    };
    return `${symbols[currency]}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-[#171718] border border-white/5 rounded-[40px] w-[560px] max-h-[85vh] overflow-hidden flex flex-col">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-[31px] top-[31px] bg-white/5 p-4 rounded-full hover:bg-white/10 transition-colors z-10"
        >
          <X size={16} className="text-white" />
        </button>

        {/* Header with bank info */}
        <div className="flex items-center gap-4 px-[31px] pt-[31px]">
          <div className="w-14 h-14 rounded-[12px] overflow-hidden">
            <WiseLogo />
          </div>
          <div className="flex flex-col gap-[7px]">
            <p className="text-white font-bold text-2xl">Wise Import</p>
            <p className="text-white/60 text-base">
              {fileCount > 1 ? `${fileCount} files merged • ` : ""}
              {transactions.length} transactions
            </p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="flex gap-[11px] px-[31px] pt-[16px]">
          <div className="flex-1 bg-[#1d1e20] rounded-[16px] px-4 py-5">
            <p className="text-white/60 text-base mb-4">Total spend</p>
            <p className="text-[#fa5c5c] font-bold text-[28px]">
              {formatCurrency(totalSpent)}
            </p>
            <p className="text-white/40 text-sm mt-1">
              {expenseCount} expenses
            </p>
          </div>
          <div className="flex-1 bg-[#1d1e20] rounded-[16px] px-4 py-5">
            <p className="text-white/60 text-base mb-4">Total income</p>
            <p className="text-accent-green font-bold text-[28px]">
              {formatCurrency(totalIncome)}
            </p>
            <p className="text-white/40 text-sm mt-1">{incomeCount} income</p>
          </div>
        </div>

        {/* Info sections */}
        <div className="px-[31px] pt-4 space-y-2">
          {/* Conversions skipped */}
          {conversions.length > 0 && (
            <div className="bg-white/5 rounded-2xl overflow-hidden">
              <button
                onClick={() => setShowConversions(!showConversions)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
                    <ArrowRightLeft size={16} className="text-yellow-500" />
                  </div>
                  <div className="text-left">
                    <p className="text-white text-sm font-medium">
                      {conversions.length} conversion
                      {conversions.length !== 1 ? "s" : ""} skipped
                    </p>
                    <p className="text-white/40 text-xs">
                      Money moving to yourself
                    </p>
                  </div>
                </div>
                {showConversions ? (
                  <ChevronUp size={16} className="text-white/40" />
                ) : (
                  <ChevronDown size={16} className="text-white/40" />
                )}
              </button>
              {showConversions && (
                <div className="px-4 pb-3 space-y-2">
                  {conversions.map((conv, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-sm py-2 border-t border-white/5"
                    >
                      <span className="text-white/60">{conv.date}</span>
                      <span className="text-white/80">
                        {formatWithCurrency(conv.fromAmount, conv.fromCurrency)}{" "}
                        → {formatWithCurrency(conv.toAmount, conv.toCurrency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Fees extracted */}
          {fees.length > 0 && (
            <div className="bg-white/5 rounded-2xl overflow-hidden">
              <button
                onClick={() => setShowFees(!showFees)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <Receipt size={16} className="text-blue-500" />
                  </div>
                  <div className="text-left">
                    <p className="text-white text-sm font-medium">
                      {fees.length} fee{fees.length !== 1 ? "s" : ""} extracted
                      • {formatCurrency(totalFees)}
                    </p>
                    <p className="text-white/40 text-xs">
                      Will be imported as expenses
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIncludeFees(!includeFees);
                    }}
                    className={`w-10 h-6 rounded-full transition-colors ${
                      includeFees ? "bg-accent-green" : "bg-white/20"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform mx-1 ${
                        includeFees ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                  {showFees ? (
                    <ChevronUp size={16} className="text-white/40" />
                  ) : (
                    <ChevronDown size={16} className="text-white/40" />
                  )}
                </div>
              </button>
              {showFees && (
                <div className="px-4 pb-3 space-y-2">
                  {fees.map((fee, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-sm py-2 border-t border-white/5"
                    >
                      <span className="text-white/60 truncate max-w-[280px]">
                        {fee.description}
                      </span>
                      <span className="text-[#fa5c5c]">
                        -{formatWithCurrency(fee.amount, fee.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Duplicates removed */}
          {duplicatesRemoved > 0 && (
            <div className="bg-white/5 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <Ban size={16} className="text-purple-500" />
                </div>
                <div>
                  <p className="text-white text-sm font-medium">
                    {duplicatesRemoved} duplicate
                    {duplicatesRemoved !== 1 ? "s" : ""} removed
                  </p>
                  <p className="text-white/40 text-xs">
                    Cross-currency duplicates merged
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Select all button */}
        <div className="px-[31px] pt-4">
          <button
            onClick={handleSelectAll}
            className="flex items-center gap-2.5 bg-white/5 px-4 py-[18px] rounded-full hover:bg-white/10 transition-colors"
          >
            <div
              className={`w-4 h-4 rounded-[4px] border-[0.5px] border-white/20 flex items-center justify-center overflow-hidden ${
                selectedIds.size === transactions.length
                  ? "bg-accent-green"
                  : "bg-white/10"
              }`}
            >
              {selectedIds.size === transactions.length && (
                <Check size={12} className="text-[#163300]" />
              )}
            </div>
            <span className="text-white font-medium text-base">
              {selectedCount} Selected
            </span>
          </button>
        </div>

        {/* Transactions list */}
        <div
          className="flex-1 overflow-y-auto px-[31px] pt-4 pb-[140px] scrollbar-hide"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <div className="flex flex-col gap-2">
            {transactions.map((transaction, index) => (
              <button
                key={index}
                onClick={() => handleToggle(index)}
                className="flex items-center justify-between px-4 py-5 border border-white/10 rounded-[12px] hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-4 h-4 rounded-[4px] border-[0.5px] border-white/20 flex items-center justify-center overflow-hidden ${
                      selectedIds.has(index) ? "bg-accent-green" : "bg-white/10"
                    }`}
                  >
                    {selectedIds.has(index) && (
                      <Check size={12} className="text-[#163300]" />
                    )}
                  </div>
                  <div className="text-left">
                    <span className="text-white text-base truncate max-w-[280px] block">
                      {transaction.description}
                    </span>
                    <span className="text-white/40 text-xs">
                      {transaction.date}
                    </span>
                  </div>
                </div>
                <span
                  className={`font-bold text-base whitespace-nowrap ${
                    transaction.type === "expense"
                      ? "text-[#fa5c5c]"
                      : "text-accent-green"
                  }`}
                >
                  {transaction.type === "expense" ? "-" : "+"}
                  {formatWithCurrency(transaction.amount, transaction.currency)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <style>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        {/* Import button - fixed at bottom with gradient */}
        <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-[#171718] via-[#171718]/80 to-transparent">
          <button
            onClick={handleImport}
            disabled={selectedCount === 0}
            className="w-full h-16 bg-accent-green rounded-full flex items-center justify-center hover:bg-accent-green/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-[#1d3c06] font-extrabold text-lg">
              Import {selectedCount + (includeFees ? fees.length : 0)}{" "}
              transaction
              {selectedCount + (includeFees ? fees.length : 0) !== 1 ? "s" : ""}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
