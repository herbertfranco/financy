import type { Transaction, Currency } from "../types";

// Category keywords for automatic categorization
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "Food & Dining": [
    "restaurant", "cafe", "coffee", "uber eats", "grab food", "food", "grocery",
    "supermarket", "mcdonald", "starbucks", "kfc", "pizza", "burger", "sushi",
    "delivery", "foodpanda", "deliveroo", "doordash", "grubhub"
  ],
  "Transportation": [
    "uber", "lyft", "grab", "taxi", "gas", "fuel", "petrol", "parking",
    "metro", "subway", "bus", "train", "toll", "car wash", "car service"
  ],
  "Entertainment": [
    "netflix", "spotify", "hulu", "disney", "hbo", "movie", "cinema",
    "theater", "concert", "game", "steam", "playstation", "xbox", "youtube"
  ],
  "Shopping": [
    "amazon", "walmart", "target", "ebay", "mall", "store", "shop",
    "aliexpress", "shopee", "lazada", "clothing", "fashion", "ikea"
  ],
  "Utilities": [
    "electric", "electricity", "water", "internet", "wifi", "phone", "mobile",
    "utility", "gas bill", "sewage", "cable", "broadband"
  ],
  "Health & Fitness": [
    "pharmacy", "doctor", "hospital", "medical", "clinic", "dentist",
    "gym", "fitness", "yoga", "pilates", "health", "vitamin"
  ],
  "Housing": [
    "rent", "mortgage", "insurance", "maintenance", "repair", "cleaning",
    "furniture", "home", "apartment"
  ],
  "Subscriptions": [
    "subscription", "membership", "premium", "pro", "plus", "annual"
  ],
  "Travel": [
    "flight", "airline", "hotel", "airbnb", "booking", "vacation",
    "travel", "trip", "resort"
  ],
  "Education": [
    "course", "class", "school", "university", "book", "learning",
    "udemy", "coursera", "education"
  ],
  "Personal Care": [
    "salon", "barber", "haircut", "spa", "massage", "beauty", "cosmetic"
  ],
  "Financial": [
    "transfer", "fee", "bank", "atm", "withdrawal", "exchange", "crypto"
  ],
};

export interface CategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
  transactionCount: number;
  color: string;
}

export interface MerchantSpending {
  description: string;
  totalAmount: number;
  transactionCount: number;
  percentOfTotal: number;
}

export interface IncomeSource {
  source: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

export interface RecurringExpensePattern {
  description: string;
  estimatedAmount: number;
  occurrences: number;
  frequency: "weekly" | "monthly" | "unknown";
  confidence: number;
}

export interface FinancialInsight {
  type: "positive" | "warning" | "negative" | "info";
  title: string;
  message: string;
}

// Color palette for categories
const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#FF6B6B",
  "Transportation": "#4ECDC4",
  "Entertainment": "#9B59B6",
  "Shopping": "#3498DB",
  "Utilities": "#F39C12",
  "Health & Fitness": "#2ECC71",
  "Housing": "#E74C3C",
  "Subscriptions": "#1ABC9C",
  "Travel": "#E67E22",
  "Education": "#34495E",
  "Personal Care": "#FF69B4",
  "Financial": "#95A5A6",
  "Other": "#7F8C8D",
};

/**
 * Categorize a transaction based on its description
 */
export function categorizeTransaction(description: string): string {
  const lowerDesc = description.toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(keyword => lowerDesc.includes(keyword))) {
      return category;
    }
  }

  return "Other";
}

/**
 * Get category spending breakdown
 */
export function getCategorySpending(
  transactions: Transaction[],
  displayCurrency: Currency,
  rates: { rates: Record<string, number> }
): CategoryBreakdown[] {
  const expenses = transactions.filter(t => t.type === "expense");

  const categoryMap = new Map<string, { amount: number; count: number }>();

  expenses.forEach(t => {
    const category = categorizeTransaction(t.description);
    const rate = rates.rates[t.currency] || 1;
    const displayRate = rates.rates[displayCurrency] || 1;
    const convertedAmount = (t.amount / rate) * displayRate;

    const existing = categoryMap.get(category) || { amount: 0, count: 0 };
    categoryMap.set(category, {
      amount: existing.amount + convertedAmount,
      count: existing.count + 1,
    });
  });

  const totalExpenses = Array.from(categoryMap.values())
    .reduce((sum, { amount }) => sum + amount, 0);

  const breakdown: CategoryBreakdown[] = Array.from(categoryMap.entries())
    .map(([category, { amount, count }]) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      transactionCount: count,
      color: CATEGORY_COLORS[category] || CATEGORY_COLORS["Other"],
    }))
    .sort((a, b) => b.amount - a.amount);

  return breakdown;
}

/**
 * Get top spending merchants/descriptions
 */
export function getTopMerchants(
  transactions: Transaction[],
  displayCurrency: Currency,
  rates: { rates: Record<string, number> },
  limit: number = 5
): MerchantSpending[] {
  const expenses = transactions.filter(t => t.type === "expense");

  const merchantMap = new Map<string, { amount: number; count: number }>();

  expenses.forEach(t => {
    // Normalize description
    const normalized = t.description.trim().toLowerCase();
    const rate = rates.rates[t.currency] || 1;
    const displayRate = rates.rates[displayCurrency] || 1;
    const convertedAmount = (t.amount / rate) * displayRate;

    const existing = merchantMap.get(normalized) || { amount: 0, count: 0 };
    merchantMap.set(normalized, {
      amount: existing.amount + convertedAmount,
      count: existing.count + 1,
    });
  });

  const totalExpenses = Array.from(merchantMap.values())
    .reduce((sum, { amount }) => sum + amount, 0);

  return Array.from(merchantMap.entries())
    .map(([description, { amount, count }]) => ({
      description: description.charAt(0).toUpperCase() + description.slice(1),
      totalAmount: amount,
      transactionCount: count,
      percentOfTotal: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, limit);
}

/**
 * Get income sources breakdown
 */
export function getIncomeSources(
  transactions: Transaction[],
  displayCurrency: Currency,
  rates: { rates: Record<string, number> }
): IncomeSource[] {
  const incomes = transactions.filter(t => t.type === "income");

  const sourceMap = new Map<string, { amount: number; count: number }>();

  incomes.forEach(t => {
    const normalized = t.description.trim() || "Other Income";
    const rate = rates.rates[t.currency] || 1;
    const displayRate = rates.rates[displayCurrency] || 1;
    const convertedAmount = (t.amount / rate) * displayRate;

    const existing = sourceMap.get(normalized) || { amount: 0, count: 0 };
    sourceMap.set(normalized, {
      amount: existing.amount + convertedAmount,
      count: existing.count + 1,
    });
  });

  const totalIncome = Array.from(sourceMap.values())
    .reduce((sum, { amount }) => sum + amount, 0);

  return Array.from(sourceMap.entries())
    .map(([source, { amount, count }]) => ({
      source,
      amount,
      percentage: totalIncome > 0 ? (amount / totalIncome) * 100 : 0,
      transactionCount: count,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Detect recurring expenses from transaction patterns
 */
export function detectRecurringExpenses(
  transactions: Transaction[],
  displayCurrency: Currency,
  rates: { rates: Record<string, number> }
): RecurringExpensePattern[] {
  const expenses = transactions.filter(t => t.type === "expense");

  // Group by normalized description
  const patternMap = new Map<string, { amounts: number[]; dates: Date[] }>();

  expenses.forEach(t => {
    const normalized = t.description.trim().toLowerCase();
    const rate = rates.rates[t.currency] || 1;
    const displayRate = rates.rates[displayCurrency] || 1;
    const convertedAmount = (t.amount / rate) * displayRate;

    const existing = patternMap.get(normalized) || { amounts: [], dates: [] };
    existing.amounts.push(convertedAmount);
    existing.dates.push(new Date(t.date));
    patternMap.set(normalized, existing);
  });

  const recurring: RecurringExpensePattern[] = [];

  patternMap.forEach(({ amounts, dates }, description) => {
    // Need at least 2 occurrences to be considered recurring
    if (amounts.length < 2) return;

    // Check if amounts are similar (within 20% variance)
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const variance = amounts.reduce((acc, amt) =>
      acc + Math.abs(amt - avgAmount) / avgAmount, 0) / amounts.length;

    if (variance > 0.2) return; // Too much variance

    // Determine frequency based on date intervals
    dates.sort((a, b) => a.getTime() - b.getTime());
    const intervals: number[] = [];
    for (let i = 1; i < dates.length; i++) {
      const daysDiff = (dates[i].getTime() - dates[i-1].getTime()) / (1000 * 60 * 60 * 24);
      intervals.push(daysDiff);
    }

    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;

    let frequency: "weekly" | "monthly" | "unknown" = "unknown";
    if (avgInterval >= 5 && avgInterval <= 10) frequency = "weekly";
    else if (avgInterval >= 25 && avgInterval <= 35) frequency = "monthly";

    // Calculate confidence based on consistency
    const confidence = Math.max(0, Math.min(1, 1 - variance)) *
      (frequency !== "unknown" ? 1 : 0.5);

    if (confidence > 0.3) {
      recurring.push({
        description: description.charAt(0).toUpperCase() + description.slice(1),
        estimatedAmount: avgAmount,
        occurrences: amounts.length,
        frequency,
        confidence,
      });
    }
  });

  return recurring.sort((a, b) => b.estimatedAmount - a.estimatedAmount);
}

/**
 * Calculate spending velocity (daily average and projection)
 */
export function calculateSpendingVelocity(
  transactions: Transaction[],
  totalIncome: number,
  selectedMonth: string,
  selectedYear: number,
  displayCurrency: Currency,
  rates: { rates: Record<string, number> }
): {
  dailyAverage: number;
  projectedTotal: number;
  daysElapsed: number;
  daysInMonth: number;
  onTrack: boolean;
  projectedSavings: number;
} {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const monthIndex = months.indexOf(selectedMonth);
  const daysInMonth = new Date(selectedYear, monthIndex + 1, 0).getDate();

  const today = new Date();
  const isCurrentMonth = today.getMonth() === monthIndex && today.getFullYear() === selectedYear;
  const daysElapsed = isCurrentMonth ? today.getDate() : daysInMonth;

  const expenses = transactions.filter(t => t.type === "expense");
  const totalExpenses = expenses.reduce((sum, t) => {
    const rate = rates.rates[t.currency] || 1;
    const displayRate = rates.rates[displayCurrency] || 1;
    return sum + (t.amount / rate) * displayRate;
  }, 0);

  const dailyAverage = daysElapsed > 0 ? totalExpenses / daysElapsed : 0;
  const projectedTotal = dailyAverage * daysInMonth;
  const projectedSavings = totalIncome - projectedTotal;

  return {
    dailyAverage,
    projectedTotal,
    daysElapsed,
    daysInMonth,
    onTrack: projectedTotal <= totalIncome,
    projectedSavings,
  };
}

/**
 * Calculate savings rate
 */
export function calculateSavingsRate(
  totalIncome: number,
  totalExpenses: number
): {
  rate: number;
  status: "excellent" | "good" | "fair" | "poor";
  targetRate: number;
} {
  const rate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;
  const targetRate = 20; // 20% is commonly recommended

  let status: "excellent" | "good" | "fair" | "poor";
  if (rate >= 30) status = "excellent";
  else if (rate >= 20) status = "good";
  else if (rate >= 10) status = "fair";
  else status = "poor";

  return { rate, status, targetRate };
}

/**
 * Generate financial insights based on spending patterns
 */
export function generateInsights(
  totalIncome: number,
  totalExpenses: number,
  categorySpending: CategoryBreakdown[],
  savingsRate: { rate: number; status: string }
): FinancialInsight[] {
  const insights: FinancialInsight[] = [];

  // Savings rate insight
  if (savingsRate.rate >= 30) {
    insights.push({
      type: "positive",
      title: "Great savings!",
      message: `You're saving ${savingsRate.rate.toFixed(0)}% of your income. Excellent financial discipline!`,
    });
  } else if (savingsRate.rate >= 20) {
    insights.push({
      type: "positive",
      title: "On track",
      message: `Your ${savingsRate.rate.toFixed(0)}% savings rate meets the recommended 20% target.`,
    });
  } else if (savingsRate.rate > 0) {
    insights.push({
      type: "warning",
      title: "Room for improvement",
      message: `Consider increasing your savings rate from ${savingsRate.rate.toFixed(0)}% to at least 20%.`,
    });
  } else if (totalIncome > 0) {
    insights.push({
      type: "negative",
      title: "Overspending alert",
      message: "You're spending more than you earn. Review your expenses to find areas to cut back.",
    });
  }

  // Top category insight
  if (categorySpending.length > 0) {
    const topCategory = categorySpending[0];
    if (topCategory.percentage > 40) {
      insights.push({
        type: "warning",
        title: `High ${topCategory.category} spending`,
        message: `${topCategory.percentage.toFixed(0)}% of your expenses go to ${topCategory.category}. Consider if this aligns with your priorities.`,
      });
    } else {
      insights.push({
        type: "info",
        title: "Top spending category",
        message: `${topCategory.category} is your largest expense at ${topCategory.percentage.toFixed(0)}% of total spending.`,
      });
    }
  }

  // Income vs expenses
  if (totalIncome > 0 && totalExpenses > 0) {
    const ratio = totalExpenses / totalIncome;
    if (ratio < 0.5) {
      insights.push({
        type: "positive",
        title: "Low expense ratio",
        message: "Your expenses are less than 50% of your income. Great financial health!",
      });
    }
  }

  return insights;
}
