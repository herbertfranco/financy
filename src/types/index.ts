// Currency types
export type Currency = "USD" | "AED" | "BRL" | "THB";

export const CURRENCIES: { code: Currency; symbol: string; name: string }[] = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real" },
  { code: "THB", symbol: "฿", name: "Thai Baht" },
];

// Account types
export type AccountType = "savings" | "checking" | "crypto" | "investment";

// Balance history entry for month-specific balances
export interface BalanceHistoryEntry {
  month: number; // 0-11
  year: number;
  balance: number;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  balance: number; // Current/default balance (for backwards compatibility)
  balance_history?: BalanceHistoryEntry[]; // Month-specific balances
  created_at: string;
}

// Transaction types
export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  type: TransactionType;
  amount: number;
  currency: Currency;
  description: string;
  date: string;
  created_at: string;
}

// Pending item types
export type PendingItemType = "bill" | "incoming";

export interface PendingItem {
  id: string;
  user_id: string;
  type: PendingItemType;
  name: string;
  amount: number;
  currency: Currency;
  due_date: string;
  is_completed: boolean;
  created_at: string;
}

// Subscription types
export type BillingCycle = "monthly" | "yearly";

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  currency: Currency;
  billing_cycle: BillingCycle;
  icon_url: string | null;
  next_billing_date: string;
  is_active: boolean;
}

// Goal types
export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  target_date: string;
  currency: Currency;
}

// Todo types
export interface Todo {
  id: string;
  user_id: string;
  title: string;
  is_completed: boolean;
  due_date: string | null;
  created_at: string;
}

// Exchange rates
export interface ExchangeRates {
  base: Currency;
  rates: Record<Currency, number>;
  last_updated: string;
}

// User preferences
export interface UserPreferences {
  display_currency: Currency;
}

// Insights types
export interface SpendingTrend {
  date: string;
  amount: number;
}

export interface WealthHealth {
  score: number;
  label: string;
  change: number;
}

export interface SavingsProjection {
  target_date: string;
  projected_amount: number;
  change: number;
}

// Wise CSV Import types
export type WiseTransactionType = "CREDIT" | "DEBIT";
export type WiseDetailsType =
  | "CARD"
  | "TRANSFER"
  | "DEPOSIT"
  | "CONVERSION"
  | "UNKNOWN";

export interface WiseTransaction {
  id: string; // TransferWise ID
  date: string;
  dateTime: string;
  amount: number;
  currency: Currency;
  description: string;
  merchant: string;
  transactionType: WiseTransactionType;
  detailsType: WiseDetailsType;
  fees: number;
  exchangeFrom: Currency | null;
  exchangeTo: Currency | null;
  exchangeRate: number | null;
  exchangeToAmount: number | null;
  originalRow: Record<string, string>;
}

export interface WiseConversion {
  id: string;
  date: string;
  fromAmount: number;
  fromCurrency: Currency;
  toAmount: number;
  toCurrency: Currency;
  exchangeRate: number;
  fees: number;
}

export interface WiseParseResult {
  transactions: WiseParsedTransaction[]; // Final importable transactions
  conversions: WiseConversion[]; // Skipped conversions (for display)
  fees: WiseParsedTransaction[]; // Extracted fee transactions
  duplicatesRemoved: number; // Count of cross-currency duplicates removed
  rawTransactions: WiseTransaction[]; // All parsed rows
  fileCount: number; // Number of files merged
}

export interface WiseParsedTransaction {
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  originalRow: Record<string, string>;
  wiseId: string; // TransferWise ID for reference
}
