import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type {
  Account,
  AccountType,
  Currency,
  BalanceHistoryEntry,
} from "../types";

const DEMO_ACCOUNTS_KEY = "demo_accounts";

// Helper to get demo accounts from localStorage
function getDemoAccounts(): Account[] {
  const stored = localStorage.getItem(DEMO_ACCOUNTS_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  // Return a default account for demo mode
  const defaultAccount: Account = {
    id: "demo-account-1",
    user_id: "demo-user",
    name: "Main Account",
    type: "checking",
    currency: "USD",
    balance: 0,
    balance_history: [],
    created_at: new Date().toISOString(),
  };
  localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify([defaultAccount]));
  return [defaultAccount];
}

// Helper to save demo accounts to localStorage
function saveDemoAccounts(accounts: Account[]): void {
  localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts));
}

// Generate a unique ID for demo mode
function generateId(): string {
  return `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Helper to get balance for a specific month/year
export function getBalanceForMonth(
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
  // (for past months that haven't been explicitly set)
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

  // If viewing a month BEFORE any history entries, return the base balance
  // This handles the case where account was created with a balance before history tracking
  return account.balance;
}

// Helper to update balance for a specific month and all future months
function updateBalanceHistory(
  account: Account,
  newBalance: number,
  month: number,
  year: number,
): BalanceHistoryEntry[] {
  const history = account.balance_history || [];

  // Remove entries for the specified month/year and any future months
  const filteredHistory = history.filter((h) => {
    if (h.year < year) return true;
    if (h.year === year && h.month < month) return true;
    return false;
  });

  // Add the new entry for the specified month
  filteredHistory.push({ month, year, balance: newBalance });

  return filteredHistory;
}

export function useAccounts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["accounts", user?.id],
    queryFn: async () => {
      if (!user) return [];

      if (isDemoMode) {
        return getDemoAccounts();
      }

      const { data, error } = await supabase
        .from("accounts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Account[];
    },
    enabled: !!user,
  });

  const addAccount = useMutation({
    mutationFn: async (account: {
      name: string;
      type: AccountType;
      currency: Currency;
      balance: number;
      month?: number;
      year?: number;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { month, year, ...accountData } = account;
      const initialHistory: BalanceHistoryEntry[] = [];

      // If month/year provided, add to history
      if (month !== undefined && year !== undefined) {
        initialHistory.push({ month, year, balance: account.balance });
      }

      if (isDemoMode) {
        const newAccount: Account = {
          ...accountData,
          id: generateId(),
          user_id: user.id,
          balance_history: initialHistory,
          created_at: new Date().toISOString(),
        };
        const accounts = getDemoAccounts();
        accounts.unshift(newAccount);
        saveDemoAccounts(accounts);
        return newAccount;
      }

      const insertData: Record<string, unknown> = {
        ...accountData,
        user_id: user.id,
      };

      // Only include balance_history if it has entries
      if (initialHistory.length > 0) {
        insertData.balance_history = initialHistory;
      }

      console.log("Adding account to Supabase:", insertData);

      const { data, error } = await supabase
        .from("accounts")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error("Supabase error adding account:", error);
        throw error;
      }
      console.log("Account added successfully:", data);
      return data as Account;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (error) => {
      console.error("Error adding account:", error);
    },
  });

  const updateAccount = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Account> & { id: string }) => {
      if (isDemoMode) {
        const accounts = getDemoAccounts();
        const index = accounts.findIndex((a) => a.id === id);
        if (index !== -1) {
          accounts[index] = { ...accounts[index], ...updates };
          saveDemoAccounts(accounts);
          return accounts[index];
        }
        throw new Error("Account not found");
      }

      const { data, error } = await supabase
        .from("accounts")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Account;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });

  // New mutation for updating balance with month context
  const updateAccountBalance = useMutation({
    mutationFn: async ({
      id,
      balance,
      month,
      year,
    }: {
      id: string;
      balance: number;
      month: number;
      year: number;
    }) => {
      if (isDemoMode) {
        const accounts = getDemoAccounts();
        const index = accounts.findIndex((a) => a.id === id);
        if (index !== -1) {
          const account = accounts[index];
          const newHistory = updateBalanceHistory(
            account,
            balance,
            month,
            year,
          );
          accounts[index] = {
            ...account,
            balance_history: newHistory,
            // Don't update account.balance - it serves as the "original" balance
            // for months before history tracking started
          };
          saveDemoAccounts(accounts);
          return accounts[index];
        }
        throw new Error("Account not found");
      }

      // For Supabase, first get the current account
      const { data: currentAccount, error: fetchError } = await supabase
        .from("accounts")
        .select("*")
        .eq("id", id)
        .single();

      if (fetchError) throw fetchError;

      const newHistory = updateBalanceHistory(
        currentAccount as Account,
        balance,
        month,
        year,
      );

      // Don't update account.balance - only update balance_history
      const { data, error } = await supabase
        .from("accounts")
        .update({ balance_history: newHistory })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Account;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });

  const deleteAccount = useMutation({
    mutationFn: async (id: string) => {
      if (isDemoMode) {
        const accounts = getDemoAccounts();
        const filtered = accounts.filter((a) => a.id !== id);
        saveDemoAccounts(filtered);
        return;
      }

      const { error } = await supabase.from("accounts").delete().eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });

  return {
    accounts: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addAccount,
    updateAccount,
    updateAccountBalance,
    deleteAccount,
    getBalanceForMonth,
  };
}
