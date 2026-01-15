import { useState, useRef } from "react";
import { Upload, FileText, Check, AlertCircle } from "lucide-react";
import { Modal } from "./ui/Modal";
import {
  parseBankStatementCSV,
  categorizeTransaction,
  type ParsedTransaction,
} from "../lib/csvParser";
import { useCurrency } from "../context/CurrencyContext";
import type { Currency } from "../types";

interface StatementUploadProps {
  onImport: (
    transactions: {
      type: "income" | "expense";
      amount: number;
      currency: Currency;
      description: string;
      date: string;
    }[],
  ) => Promise<void>;
}

export function StatementUpload({ onImport }: StatementUploadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [parsedTransactions, setParsedTransactions] = useState<
    ParsedTransaction[]
  >([]);
  const [selectedTransactions, setSelectedTransactions] = useState<Set<number>>(
    new Set(),
  );
  const [detectedFormat, setDetectedFormat] = useState<
    "wise" | "mashreq" | "unknown"
  >("unknown");
  const [errors, setErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { format: formatCurrency } = useCurrency();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const result = parseBankStatementCSV(content);

      setParsedTransactions(result.transactions);
      setDetectedFormat(result.format);
      setErrors(result.errors);

      // Select all transactions by default
      setSelectedTransactions(
        new Set(result.transactions.map((_, index) => index)),
      );

      if (result.transactions.length > 0) {
        setIsOpen(true);
      } else {
        setErrors((prev) => [...prev, "No valid transactions found in file"]);
        setIsOpen(true);
      }
    };

    reader.onerror = () => {};

    reader.readAsText(file);

    // Reset the input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const toggleTransaction = (index: number) => {
    const newSelected = new Set(selectedTransactions);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedTransactions(newSelected);
  };

  const toggleAll = () => {
    if (selectedTransactions.size === parsedTransactions.length) {
      setSelectedTransactions(new Set());
    } else {
      setSelectedTransactions(
        new Set(parsedTransactions.map((_, index) => index)),
      );
    }
  };

  const handleImport = async () => {
    setIsImporting(true);

    try {
      const transactionsToImport = parsedTransactions
        .filter((_, index) => selectedTransactions.has(index))
        .map((t) => ({
          type: t.type,
          amount: t.amount,
          currency: t.currency,
          description: t.description,
          date: t.date,
        }));

      await onImport(transactionsToImport);

      setIsOpen(false);
      setParsedTransactions([]);
      setSelectedTransactions(new Set());
    } catch (error) {
      console.error("Import failed:", error);
    } finally {
      setIsImporting(false);
    }
  };

  const formatFormatName = (f: string) => {
    switch (f) {
      case "wise":
        return "Wise (TransferWise)";
      case "mashreq":
        return "Mashreq Bank";
      default:
        return "Unknown";
    }
  };

  const totalSelected = Array.from(selectedTransactions).reduce(
    (acc, index) => {
      const t = parsedTransactions[index];
      if (!t) return acc;
      if (t.type === "expense") {
        return { ...acc, expenses: acc.expenses + t.amount };
      }
      return { ...acc, income: acc.income + t.amount };
    },
    { income: 0, expenses: 0 },
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleFileSelect}
        className="hidden"
      />

      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center gap-2 bg-bg-card px-4 py-2 rounded-full text-text-primary text-sm font-medium hover:bg-white/10 transition-colors"
      >
        <Upload size={16} />
        <span>Upload CSV</span>
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Import Transactions"
      >
        <div className="space-y-4">
          {/* Format detected */}
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <FileText size={16} />
            <span>Format detected: {formatFormatName(detectedFormat)}</span>
          </div>

          {/* Errors */}
          {errors.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              {errors.map((error, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 text-red-400 text-sm"
                >
                  <AlertCircle size={14} />
                  <span>{error}</span>
                </div>
              ))}
            </div>
          )}

          {/* Summary */}
          {parsedTransactions.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-bg-card rounded-lg p-3">
                  <div className="text-xs text-text-secondary">Income</div>
                  <div className="text-accent-green font-semibold">
                    +{formatCurrency(totalSelected.income, "USD")}
                  </div>
                </div>
                <div className="bg-bg-card rounded-lg p-3">
                  <div className="text-xs text-text-secondary">Expenses</div>
                  <div className="text-accent-red font-semibold">
                    -{formatCurrency(totalSelected.expenses, "USD")}
                  </div>
                </div>
              </div>

              {/* Select all */}
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-sm text-text-secondary">
                  {selectedTransactions.size} of {parsedTransactions.length}{" "}
                  selected
                </span>
                <button
                  onClick={toggleAll}
                  className="text-sm text-accent-green hover:underline"
                >
                  {selectedTransactions.size === parsedTransactions.length
                    ? "Deselect all"
                    : "Select all"}
                </button>
              </div>

              {/* Transaction list */}
              <div className="max-h-[300px] overflow-y-auto space-y-2">
                {parsedTransactions.map((t, index) => (
                  <div
                    key={index}
                    onClick={() => toggleTransaction(index)}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedTransactions.has(index)
                        ? "bg-bg-card border border-accent-green/30"
                        : "bg-bg-card/50 border border-transparent"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center ${
                        selectedTransactions.has(index)
                          ? "bg-accent-green"
                          : "border border-border"
                      }`}
                    >
                      {selectedTransactions.has(index) && (
                        <Check size={14} className="text-black" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-text-primary truncate">
                        {t.description}
                      </div>
                      <div className="text-xs text-text-secondary">
                        {new Date(t.date).toLocaleDateString()} ·{" "}
                        {categorizeTransaction(t.description)}
                      </div>
                    </div>

                    <div
                      className={`text-sm font-medium ${
                        t.type === "income"
                          ? "text-accent-green"
                          : "text-accent-red"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatCurrency(t.amount, t.currency)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Import button */}
              <button
                onClick={handleImport}
                disabled={selectedTransactions.size === 0 || isImporting}
                className="w-full py-3 bg-accent-green text-black font-semibold rounded-full hover:bg-accent-green/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isImporting
                  ? "Importing..."
                  : `Import ${selectedTransactions.size} transaction${selectedTransactions.size !== 1 ? "s" : ""}`}
              </button>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
