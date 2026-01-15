import { useState, useRef } from "react";
import { Header } from "../components/layout/Header";
import type { TabId } from "../components/layout/TabNavigation";
import {
  FinancialHealthSummary,
  CategorySpending,
  TopMerchants,
  MonthlyComparison,
  SpendingVelocity,
  IncomeSources,
  SavingsRate,
  RecurringExpenses,
} from "../components/insights";
import { parseBankStatementCSV } from "../lib/csvParser";
import { TransactionForm, ImportPreviewModal } from "../components/forms";
import type { ParseResult } from "../lib/csvParser";
import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";
import { useAccounts, useTransactions } from "../hooks";
import type { TransactionType, Currency } from "../types";
import {
  calculateTotalExpenses,
  calculateTotalIncome,
  filterTransactionsByMonth,
  getMonthIndex,
} from "../lib/calculations";

interface InsightsProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  selectedMonth: string;
  selectedYear: number;
  onMonthChange: (month: string) => void;
  onYearChange: (year: number) => void;
}

export function Insights({
  activeTab,
  onTabChange,
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
}: InsightsProps) {
  useAuth();
  const { rates, displayCurrency } = useCurrency();

  // Data hooks
  const { accounts } = useAccounts();
  const { transactions, addTransaction, bulkAddTransactions } =
    useTransactions();

  // Modal states
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [importPreviewOpen, setImportPreviewOpen] = useState(false);
  const [parsedCSVData, setParsedCSVData] = useState<ParseResult | null>(null);

  // File input ref for CSV upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Calculate metrics
  const defaultRates = rates || {
    base: "USD" as const,
    rates: { USD: 1, AED: 3.67, BRL: 5.0, THB: 35.0 },
    last_updated: "",
  };

  // Filter transactions by selected month and year
  const monthlyTransactions = filterTransactionsByMonth(
    transactions,
    selectedMonth,
    selectedYear,
  );

  // Get previous month transactions for comparison
  const prevMonthIndex = getMonthIndex(selectedMonth) - 1;
  const prevMonth = prevMonthIndex < 0 ? 11 : prevMonthIndex;
  const prevYear = prevMonthIndex < 0 ? selectedYear - 1 : selectedYear;
  const months = [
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
  const previousMonthTransactions = filterTransactionsByMonth(
    transactions,
    months[prevMonth],
    prevYear,
  );

  const totalExpenses = calculateTotalExpenses(
    monthlyTransactions,
    displayCurrency,
    defaultRates,
  );
  const totalIncome = calculateTotalIncome(
    monthlyTransactions,
    displayCurrency,
    defaultRates,
  );

  const prevTotalExpenses = calculateTotalExpenses(
    previousMonthTransactions,
    displayCurrency,
    defaultRates,
  );
  const prevTotalIncome = calculateTotalIncome(
    previousMonthTransactions,
    displayCurrency,
    defaultRates,
  );

  // Form submit handlers
  const handleAddTransaction = async (data: {
    account_id: string;
    type: TransactionType;
    amount: number;
    currency: Currency;
    description: string;
    date: string;
  }) => {
    await addTransaction.mutateAsync(data);
  };

  const handleImportTransactions = async (
    importedTransactions: {
      type: "income" | "expense";
      amount: number;
      currency: Currency;
      description: string;
      date: string;
    }[],
  ) => {
    const defaultAccountId = accounts[0]?.id || "none";
    const transactionsWithAccount = importedTransactions.map((t) => ({
      type: t.type,
      amount: t.amount,
      currency: t.currency,
      description: t.description,
      date: t.date,
      account_id: defaultAccountId,
    }));

    try {
      await bulkAddTransactions.mutateAsync(transactionsWithAccount);
    } catch (error) {
      console.error("Failed to import transactions:", error);
      throw error;
    }
  };

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const result = parseBankStatementCSV(text);

      if (result.errors.length > 0) {
        console.error("CSV parsing errors:", result.errors);
        alert(`Error parsing CSV: ${result.errors.join(", ")}`);
        return;
      }

      if (result.transactions.length > 0) {
        setParsedCSVData(result);
        setImportPreviewOpen(true);
      } else {
        alert("No transactions found in the CSV file.");
      }
    };
    reader.readAsText(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-8">
      {/* Hidden file input for CSV upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".csv"
        className="hidden"
      />

      <Header
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
        onAddExpense={() => setExpenseModalOpen(true)}
        onAddIncome={() => setIncomeModalOpen(true)}
        onUploadClick={() => fileInputRef.current?.click()}
        activeTab={activeTab}
        onTabChange={onTabChange}
      />

      <main className="px-4 md:px-[68px]">
        {/* Insights Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-6 gap-4">
          {/* Row 1: Financial Health Summary + Category Spending */}
          <div className="lg:col-span-3">
            <FinancialHealthSummary
              transactions={monthlyTransactions}
              totalIncome={totalIncome}
              totalExpenses={totalExpenses}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>
          <div className="lg:col-span-3">
            <CategorySpending
              transactions={monthlyTransactions}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>

          {/* Row 2: Top Merchants + Monthly Comparison + Spending Velocity */}
          <div className="lg:col-span-2">
            <TopMerchants
              transactions={monthlyTransactions}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>
          <div className="lg:col-span-2">
            <MonthlyComparison
              currentIncome={totalIncome}
              currentExpenses={totalExpenses}
              previousIncome={prevTotalIncome}
              previousExpenses={prevTotalExpenses}
              currentMonth={selectedMonth}
              previousMonth={months[prevMonth]}
            />
          </div>
          <div className="lg:col-span-2">
            <SpendingVelocity
              transactions={monthlyTransactions}
              totalIncome={totalIncome}
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>

          {/* Row 3: Income Sources + Savings Rate + Recurring Expenses */}
          <div className="lg:col-span-2">
            <IncomeSources
              transactions={monthlyTransactions}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>
          <div className="lg:col-span-2">
            <SavingsRate
              totalIncome={totalIncome}
              totalExpenses={totalExpenses}
              allTransactions={transactions}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>
          <div className="lg:col-span-2">
            <RecurringExpenses
              transactions={transactions}
              rates={defaultRates}
              displayCurrency={displayCurrency}
            />
          </div>
        </section>
      </main>

      {/* Modals */}
      <TransactionForm
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        type="expense"
        accounts={accounts}
        selectedMonth={selectedMonth}
        onSubmit={handleAddTransaction}
      />
      <TransactionForm
        isOpen={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        type="income"
        accounts={accounts}
        selectedMonth={selectedMonth}
        onSubmit={handleAddTransaction}
      />
      {parsedCSVData && (
        <ImportPreviewModal
          isOpen={importPreviewOpen}
          onClose={() => {
            setImportPreviewOpen(false);
            setParsedCSVData(null);
          }}
          transactions={parsedCSVData.transactions}
          format={parsedCSVData.format}
          onImport={async (selectedTransactions) => {
            try {
              await handleImportTransactions(selectedTransactions);
              setImportPreviewOpen(false);
              setParsedCSVData(null);
              alert(
                `Successfully imported ${selectedTransactions.length} transactions!`,
              );
            } catch (error: unknown) {
              console.error("Error importing transactions:", error);
              let errorMessage = "Unknown error";
              if (error instanceof Error) {
                errorMessage = error.message;
              }
              alert(`Error importing transactions: ${errorMessage}`);
            }
          }}
        />
      )}
    </div>
  );
}
