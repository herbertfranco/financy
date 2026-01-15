import type {
  Transaction,
  Account,
  Subscription,
  ExchangeRates,
  Currency,
  BalanceHistoryEntry,
} from "../types";
import { convertCurrency } from "./currency";

// Helper to get balance for a specific month/year (duplicated from useAccounts for use in calculations)
function getBalanceForMonth(
  account: Account,
  month: number,
  year: number,
): number {
  if (!account.balance_history || account.balance_history.length === 0) {
    return account.balance;
  }

  // Sort history by date (oldest first for proper lookup)
  const sortedHistory = [...account.balance_history].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

  // Find exact match first
  const exactMatch = sortedHistory.find(
    (h) => h.month === month && h.year === year,
  );
  if (exactMatch) {
    return exactMatch.balance;
  }

  // Find the most recent entry BEFORE the requested month/year
  let previousEntry: BalanceHistoryEntry | undefined;
  for (const h of sortedHistory) {
    const entryDate = h.year * 12 + h.month;
    const requestedDate = year * 12 + month;
    if (entryDate < requestedDate) {
      previousEntry = h;
    } else {
      break;
    }
  }

  if (previousEntry) {
    return previousEntry.balance;
  }

  return account.balance;
}

export interface WealthScoreResult {
  score: number;
  label: string;
  change: number;
  isEmpty: boolean;
}

const MONTHS = [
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

// Helper to get month index from month name
export function getMonthIndex(monthName: string): number {
  return MONTHS.indexOf(monthName);
}

// Helper to filter transactions by month
export function filterTransactionsByMonth(
  transactions: Transaction[],
  monthName: string,
  year?: number,
): Transaction[] {
  const monthIndex = getMonthIndex(monthName);
  const targetYear = year || new Date().getFullYear();

  return transactions.filter((t) => {
    const date = new Date(t.date);
    return date.getMonth() === monthIndex && date.getFullYear() === targetYear;
  });
}

export interface SavingsProjectionResult {
  projectedAmount: number;
  targetDate: string;
  change: number;
}

// Calculate total balance across all accounts in target currency
export function calculateTotalBalance(
  accounts: Account[],
  targetCurrency: Currency,
  rates: ExchangeRates,
  month?: number,
  year?: number,
): number {
  return accounts.reduce((total, account) => {
    const balance =
      month !== undefined && year !== undefined
        ? getBalanceForMonth(account, month, year)
        : account.balance;
    return (
      total + convertCurrency(balance, account.currency, targetCurrency, rates)
    );
  }, 0);
}

// Calculate total income for a period
export function calculateTotalIncome(
  transactions: Transaction[],
  targetCurrency: Currency,
  rates: ExchangeRates,
): number {
  return transactions
    .filter((t) => t.type === "income")
    .reduce((total, t) => {
      return (
        total + convertCurrency(t.amount, t.currency, targetCurrency, rates)
      );
    }, 0);
}

// Calculate total expenses for a period
export function calculateTotalExpenses(
  transactions: Transaction[],
  targetCurrency: Currency,
  rates: ExchangeRates,
): number {
  return transactions
    .filter((t) => t.type === "expense")
    .reduce((total, t) => {
      return (
        total + convertCurrency(t.amount, t.currency, targetCurrency, rates)
      );
    }, 0);
}

// Calculate monthly subscription total
export function calculateMonthlySubscriptions(
  subscriptions: Subscription[],
  targetCurrency: Currency,
  rates: ExchangeRates,
): number {
  return subscriptions
    .filter((s) => s.is_active)
    .reduce((total, s) => {
      const monthlyAmount =
        s.billing_cycle === "yearly" ? s.amount / 12 : s.amount;
      return (
        total +
        convertCurrency(monthlyAmount, s.currency, targetCurrency, rates)
      );
    }, 0);
}

// Calculate wealth score (0-10) based on spending ratio
export function calculateWealthScore(
  income: number,
  expenses: number,
): WealthScoreResult {
  // Empty state - no income data
  if (income === 0) {
    return { score: 0, label: "", change: 0, isEmpty: true };
  }

  const spendingRatio = expenses / income;

  let score: number;
  let label: string;

  if (spendingRatio > 1) {
    // Spend more than earn
    score = 0;
    label = "Unhealthy";
  } else if (spendingRatio >= 0.8) {
    // 80-100%: score 1-3
    score = 3 - ((spendingRatio - 0.8) / 0.2) * 2;
    label = "Not good";
  } else if (spendingRatio >= 0.4) {
    // 40-80%: score 3-5
    score = 5 - ((spendingRatio - 0.4) / 0.4) * 2;
    label = "Good";
  } else if (spendingRatio >= 0.3) {
    // 30-40%: score 6-7
    score = 7 - ((spendingRatio - 0.3) / 0.1) * 1;
    label = "Very good";
  } else {
    // 0-30%: score 7-10
    score = 10 - (spendingRatio / 0.3) * 3;
    label = "Excellent";
  }

  return {
    score: Math.round(score * 10) / 10,
    label,
    change: 0,
    isEmpty: false,
  };
}

// Project future savings
export function calculateSavingsProjection(
  currentSavings: number,
  monthlyIncome: number,
  monthlyExpenses: number,
  targetYear: number,
  previousProjection?: number,
): SavingsProjectionResult {
  const monthlySavings = monthlyIncome - monthlyExpenses;
  const currentYear = new Date().getFullYear();
  const monthsUntilTarget = (targetYear - currentYear) * 12;

  const projectedAmount = currentSavings + monthlySavings * monthsUntilTarget;
  const targetDate = `${targetYear}`;

  const change =
    previousProjection !== undefined
      ? ((projectedAmount - previousProjection) / previousProjection) * 100
      : 0;

  return {
    projectedAmount: Math.max(0, projectedAmount),
    targetDate,
    change: Math.round(change),
  };
}

// Get spending by week for charts
export function getWeeklySpending(
  transactions: Transaction[],
  targetCurrency: Currency,
  rates: ExchangeRates,
): { week: string; amount: number }[] {
  const expenses = transactions.filter((t) => t.type === "expense");
  const weeks: Record<string, number> = {};

  expenses.forEach((t) => {
    const date = new Date(t.date);
    const weekNum = Math.ceil(date.getDate() / 7);
    const weekKey = `${weekNum} week`;
    const amount = convertCurrency(t.amount, t.currency, targetCurrency, rates);
    weeks[weekKey] = (weeks[weekKey] || 0) + amount;
  });

  return ["1 week", "2 week", "3 week", "4 week"].map((week) => ({
    week,
    amount: weeks[week] || 0,
  }));
}

// Get income by week for charts
export function getWeeklyIncome(
  transactions: Transaction[],
  targetCurrency: Currency,
  rates: ExchangeRates,
): { week: string; amount: number }[] {
  const income = transactions.filter((t) => t.type === "income");
  const weeks: Record<string, number> = {};

  income.forEach((t) => {
    const date = new Date(t.date);
    const weekNum = Math.ceil(date.getDate() / 7);
    const weekKey = `${weekNum} week`;
    const amount = convertCurrency(t.amount, t.currency, targetCurrency, rates);
    weeks[weekKey] = (weeks[weekKey] || 0) + amount;
  });

  return ["1 week", "2 week", "3 week", "4 week"].map((week) => ({
    week,
    amount: weeks[week] || 0,
  }));
}

// Get daily spending data for smoother charts (28 days)
export function getDailySpending(
  transactions: Transaction[],
  targetCurrency: Currency,
  rates: ExchangeRates,
  monthName: string,
  year: number,
): { day: number; amount: number; week: string; transactionCount: number }[] {
  const expenses = transactions.filter((t) => t.type === "expense");
  const monthIndex = getMonthIndex(monthName);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  // Initialize all days with 0
  const dailyData: {
    day: number;
    amount: number;
    week: string;
    transactionCount: number;
  }[] = [];

  for (let day = 1; day <= Math.min(daysInMonth, 28); day++) {
    const weekNum = Math.ceil(day / 7);
    // Only show week label on day 7, 14, 21, 28 (end of each week)
    const weekLabel = day % 7 === 0 ? `${weekNum} Week` : "";
    dailyData.push({ day, amount: 0, week: weekLabel, transactionCount: 0 });
  }

  // Fill in actual spending data
  expenses.forEach((t) => {
    const date = new Date(t.date);
    if (date.getMonth() === monthIndex && date.getFullYear() === year) {
      const day = date.getDate();
      if (day <= 28) {
        const amount = convertCurrency(
          t.amount,
          t.currency,
          targetCurrency,
          rates,
        );
        dailyData[day - 1].amount += amount;
        dailyData[day - 1].transactionCount += 1;
      }
    }
  });

  return dailyData;
}

// Get daily income data for smoother charts (28 days)
export function getDailyIncome(
  transactions: Transaction[],
  targetCurrency: Currency,
  rates: ExchangeRates,
  monthName: string,
  year: number,
): { day: number; amount: number; week: string; transactionCount: number }[] {
  const income = transactions.filter((t) => t.type === "income");
  const monthIndex = getMonthIndex(monthName);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  // Initialize all days with 0
  const dailyData: {
    day: number;
    amount: number;
    week: string;
    transactionCount: number;
  }[] = [];

  for (let day = 1; day <= Math.min(daysInMonth, 28); day++) {
    const weekNum = Math.ceil(day / 7);
    // Only show week label on day 7, 14, 21, 28 (end of each week)
    const weekLabel = day % 7 === 0 ? `${weekNum} Week` : "";
    dailyData.push({ day, amount: 0, week: weekLabel, transactionCount: 0 });
  }

  // Fill in actual income data
  income.forEach((t) => {
    const date = new Date(t.date);
    if (date.getMonth() === monthIndex && date.getFullYear() === year) {
      const day = date.getDate();
      if (day <= 28) {
        const amount = convertCurrency(
          t.amount,
          t.currency,
          targetCurrency,
          rates,
        );
        dailyData[day - 1].amount += amount;
        dailyData[day - 1].transactionCount += 1;
      }
    }
  });

  return dailyData;
}
