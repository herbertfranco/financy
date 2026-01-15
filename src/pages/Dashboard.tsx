import { useState, useRef } from "react";
import { Header } from "../components/layout/Header";
import type { TabId } from "../components/layout/TabNavigation";
import {
  SpentChart,
  IncomeChart,
  PendingPayments,
  SavingsDonut,
  Subscriptions,
  WealthScore,
  ExpectedSavings,
  TodoList,
} from "../components/dashboard";
import { parseBankStatementCSV, parseWiseCSVAdvanced } from "../lib/csvParser";
import {
  TransactionForm,
  PendingItemForm,
  AccountForm,
  TodoForm,
  SubscriptionForm,
  ImportPreviewModal,
  WiseImportPreviewModal,
} from "../components/forms";
import type { ParseResult } from "../lib/csvParser";
import type { WiseParseResult } from "../types";
import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";
import {
  useAccounts,
  useTransactions,
  usePendingItems,
  useSubscriptions,
  useTodos,
} from "../hooks";
import type {
  Todo,
  TransactionType,
  PendingItemType,
  Currency,
  AccountType,
  BillingCycle,
  Subscription,
} from "../types";
import {
  calculateTotalExpenses,
  calculateTotalIncome,
  calculateWealthScore,
  calculateSavingsProjection,
  calculateTotalBalance,
  getDailySpending,
  getDailyIncome,
  filterTransactionsByMonth,
  getMonthIndex,
} from "../lib/calculations";

interface DashboardProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  selectedMonth: string;
  selectedYear: number;
  onMonthChange: (month: string) => void;
  onYearChange: (year: number) => void;
}

export function Dashboard({
  activeTab,
  onTabChange,
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
}: DashboardProps) {
  useAuth(); // Auth context needed for session
  const { rates, displayCurrency } = useCurrency();

  // Data hooks
  const {
    accounts,
    addAccount,
    updateAccount,
    updateAccountBalance,
    deleteAccount,
  } = useAccounts();
  const {
    transactions,
    addTransaction,
    deleteTransaction,
    bulkDeleteTransactions,
    bulkAddTransactions,
  } = useTransactions();
  const { pendingItems, addPendingItem, togglePendingItem } = usePendingItems();
  const {
    subscriptions,
    addSubscription,
    updateSubscription,
    deleteSubscription,
  } = useSubscriptions();
  const { todos, addTodo, toggleTodo } = useTodos();

  // Modal states
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [incomingModalOpen, setIncomingModalOpen] = useState(false);
  const [savingsModalOpen, setSavingsModalOpen] = useState(false);
  const [todoModalOpen, setTodoModalOpen] = useState(false);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] =
    useState<Subscription | null>(null);
  const [importPreviewOpen, setImportPreviewOpen] = useState(false);
  const [parsedCSVData, setParsedCSVData] = useState<ParseResult | null>(null);

  // Wise advanced import state
  const [wiseImportPreviewOpen, setWiseImportPreviewOpen] = useState(false);
  const [wiseParseResult, setWiseParseResult] =
    useState<WiseParseResult | null>(null);

  // File input ref for CSV upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Calculate metrics
  const defaultRates = rates || {
    base: "USD" as const,
    rates: { USD: 1, AED: 3.67, BRL: 5.0, THB: 35.0 },
    last_updated: "",
  };

  // Filter transactions by selected month and year (for spent/income only)
  const monthlyTransactions = filterTransactionsByMonth(
    transactions,
    selectedMonth,
    selectedYear,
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
  const totalBalance = calculateTotalBalance(
    accounts,
    displayCurrency,
    defaultRates,
    getMonthIndex(selectedMonth),
    selectedYear,
  );
  const dailySpending = getDailySpending(
    transactions,
    displayCurrency,
    defaultRates,
    selectedMonth,
    selectedYear,
  );
  const dailyIncome = getDailyIncome(
    transactions,
    displayCurrency,
    defaultRates,
    selectedMonth,
    selectedYear,
  );

  const wealthScore = calculateWealthScore(totalIncome, totalExpenses);
  const savingsProjection = calculateSavingsProjection(
    totalBalance,
    totalIncome,
    totalExpenses,
    2031,
  );

  // Handlers
  const handleTogglePending = async (id: string, completed: boolean) => {
    // Find the pending item
    const pendingItem = pendingItems.find((item) => item.id === id);

    // Toggle the pending item
    await togglePendingItem.mutateAsync({ id, is_completed: completed });

    // If marking as completed and it's a bill, create an expense transaction
    if (completed && pendingItem && pendingItem.type === "bill") {
      const defaultAccountId = accounts[0]?.id || "pending";
      await addTransaction.mutateAsync({
        account_id: defaultAccountId,
        type: "expense",
        amount: pendingItem.amount,
        currency: pendingItem.currency,
        description: pendingItem.name,
        date: new Date().toISOString().split("T")[0],
      });
    }
  };

  const handleToggleTodo = (id: string, completed: boolean) => {
    toggleTodo.mutate({ id, is_completed: completed });
  };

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

  const handleAddPendingItem = async (data: {
    type: PendingItemType;
    name: string;
    amount: number;
    currency: Currency;
    due_date: string;
  }) => {
    await addPendingItem.mutateAsync(data);
  };

  const handleAddAccount = async (data: {
    name: string;
    type: AccountType;
    currency: Currency;
    balance: number;
  }) => {
    await addAccount.mutateAsync(data);
  };

  const handleAddTodo = async (data: {
    title: string;
    due_date: string | null;
  }) => {
    await addTodo.mutateAsync(data);
  };

  const handleAddSubscription = async (data: {
    name: string;
    amount: number;
    currency: Currency;
    billing_cycle: BillingCycle;
    next_billing_date: string;
    icon_url: string | null;
  }) => {
    await addSubscription.mutateAsync(data);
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
    // Use the first account if available, otherwise use "none" as placeholder
    const defaultAccountId = accounts[0]?.id || "none";

    // Strip out any extra fields (like originalRow) that aren't in the DB schema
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

  // Handle file upload - show preview modal (supports multiple files for Wise)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Read all files
    const fileContents: string[] = [];
    const readPromises: Promise<void>[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      readPromises.push(
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            fileContents.push(event.target?.result as string);
            resolve();
          };
          reader.readAsText(file);
        }),
      );
    }

    await Promise.all(readPromises);

    // Check if this looks like Wise CSV (check first file)
    const firstFileContent = fileContents[0];
    const isWiseFormat = firstFileContent
      .toLowerCase()
      .includes("transferwise id");

    if (isWiseFormat) {
      // Use advanced Wise parser
      const result = parseWiseCSVAdvanced(fileContents);

      if (result.transactions.length > 0 || result.conversions.length > 0) {
        setWiseParseResult(result);
        setWiseImportPreviewOpen(true);
      } else {
        alert("No transactions found in the Wise CSV file(s).");
      }
    } else {
      // Use standard parser for non-Wise formats
      const result = parseBankStatementCSV(firstFileContent);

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
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-8">
      {/* Hidden file input for CSV upload (multiple for Wise) */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".csv"
        multiple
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
        {/* Main Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-6 gap-4">
          {/* Column 1: Total Spent + Todo List */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="h-[384px]">
              <SpentChart
                data={dailySpending}
                total={totalExpenses}
                transactions={monthlyTransactions}
                onDeleteTransaction={(id) => deleteTransaction.mutate(id)}
                onDeleteTransactions={(ids) =>
                  bulkDeleteTransactions.mutate(ids)
                }
              />
            </div>
            <div className="h-[440px]">
              <TodoList
                todos={todos}
                onToggle={handleToggleTodo}
                onAddNew={() => setTodoModalOpen(true)}
                onEdit={(todo: Todo) => console.log("Edit todo:", todo)}
              />
            </div>
          </div>

          {/* Column 2: Total Income + Subscriptions + Wealth Score & Expected Savings */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="h-[384px]">
              <IncomeChart
                data={dailyIncome}
                total={totalIncome}
                transactions={monthlyTransactions}
                onDeleteTransaction={(id) => deleteTransaction.mutate(id)}
                onDeleteTransactions={(ids) =>
                  bulkDeleteTransactions.mutate(ids)
                }
              />
            </div>
            <div className="h-[220px]">
              <Subscriptions
                subscriptions={subscriptions}
                onViewAll={() => setSubscriptionModalOpen(true)}
                onEdit={(subscription) => {
                  setEditingSubscription(subscription);
                  setSubscriptionModalOpen(true);
                }}
                onDelete={(id) => deleteSubscription.mutate(id)}
              />
            </div>
            <div className="flex gap-4">
              <div className="flex-1 h-[204px]">
                <WealthScore
                  score={wealthScore.score}
                  label={wealthScore.label}
                  change={wealthScore.change}
                  isEmpty={wealthScore.isEmpty}
                  income={totalIncome}
                  expenses={totalExpenses}
                />
              </div>
              <div className="flex-1 h-[204px]">
                <ExpectedSavings
                  projectedAmount={savingsProjection.projectedAmount}
                  targetYear={savingsProjection.targetDate}
                  change={savingsProjection.change}
                />
              </div>
            </div>
          </div>

          {/* Column 3: Pending Payments + Savings Donut */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="h-[184px]">
              <PendingPayments
                items={pendingItems}
                onToggle={handleTogglePending}
                onAddNew={() => setBillModalOpen(true)}
              />
            </div>
            <div className="flex-1">
              <SavingsDonut
                accounts={accounts}
                selectedMonth={getMonthIndex(selectedMonth)}
                selectedYear={selectedYear}
                onUpdateAccountBalance={(id, balance) =>
                  updateAccountBalance.mutate({
                    id,
                    balance,
                    month: getMonthIndex(selectedMonth),
                    year: selectedYear,
                  })
                }
                onUpdateAccountName={(id, name) =>
                  updateAccount.mutate({ id, name })
                }
                onDeleteAccount={(id) => deleteAccount.mutate(id)}
                onAddAccount={(data) =>
                  addAccount.mutate({
                    name: data.name,
                    type: "savings",
                    currency: data.currency,
                    balance: data.amount,
                    month: getMonthIndex(selectedMonth),
                    year: selectedYear,
                  })
                }
              />
            </div>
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
      <PendingItemForm
        isOpen={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        type="bill"
        onSubmit={handleAddPendingItem}
      />
      <PendingItemForm
        isOpen={incomingModalOpen}
        onClose={() => setIncomingModalOpen(false)}
        type="incoming"
        onSubmit={handleAddPendingItem}
      />
      <AccountForm
        isOpen={savingsModalOpen}
        onClose={() => setSavingsModalOpen(false)}
        onSubmit={handleAddAccount}
      />
      <TodoForm
        isOpen={todoModalOpen}
        onClose={() => setTodoModalOpen(false)}
        onSubmit={handleAddTodo}
      />
      <SubscriptionForm
        isOpen={subscriptionModalOpen}
        onClose={() => {
          setSubscriptionModalOpen(false);
          setEditingSubscription(null);
        }}
        onSubmit={async (data) => {
          if (editingSubscription) {
            await updateSubscription.mutateAsync({
              id: editingSubscription.id,
              ...data,
            });
          } else {
            await handleAddSubscription(data);
          }
        }}
        editingSubscription={editingSubscription}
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
              } else if (
                typeof error === "object" &&
                error !== null &&
                "message" in error
              ) {
                errorMessage = String((error as { message: unknown }).message);
              }
              alert(`Error importing transactions: ${errorMessage}`);
            }
          }}
        />
      )}

      {/* Advanced Wise Import Modal */}
      {wiseParseResult && (
        <WiseImportPreviewModal
          isOpen={wiseImportPreviewOpen}
          onClose={() => {
            setWiseImportPreviewOpen(false);
            setWiseParseResult(null);
          }}
          parseResult={wiseParseResult}
          onImport={async (
            selectedTransactions: {
              date: string;
              description: string;
              amount: number;
              currency: Currency;
              type: "income" | "expense";
            }[],
            includeFees: boolean,
          ) => {
            try {
              // Combine selected transactions with fees if included
              const allTransactions = [...selectedTransactions];
              if (includeFees && wiseParseResult.fees.length > 0) {
                wiseParseResult.fees.forEach((fee) => {
                  allTransactions.push({
                    date: fee.date,
                    description: fee.description,
                    amount: fee.amount,
                    currency: fee.currency,
                    type: fee.type,
                  });
                });
              }

              await handleImportTransactions(allTransactions);
              setWiseImportPreviewOpen(false);
              setWiseParseResult(null);
              alert(
                `Successfully imported ${allTransactions.length} transactions!`,
              );
            } catch (error: unknown) {
              console.error("Error importing Wise transactions:", error);
              let errorMessage = "Unknown error";
              if (error instanceof Error) {
                errorMessage = error.message;
              } else if (
                typeof error === "object" &&
                error !== null &&
                "message" in error
              ) {
                errorMessage = String((error as { message: unknown }).message);
              }
              alert(`Error importing transactions: ${errorMessage}`);
            }
          }}
        />
      )}
    </div>
  );
}
