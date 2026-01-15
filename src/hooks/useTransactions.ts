import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { Transaction, TransactionType, Currency } from "../types";

const DEMO_TRANSACTIONS_KEY = "demo_transactions";

// Helper to get demo transactions from localStorage
function getDemoTransactions(): Transaction[] {
  const stored = localStorage.getItem(DEMO_TRANSACTIONS_KEY);
  return stored ? JSON.parse(stored) : [];
}

// Helper to save demo transactions to localStorage
function saveDemoTransactions(transactions: Transaction[]): void {
  localStorage.setItem(DEMO_TRANSACTIONS_KEY, JSON.stringify(transactions));
}

// Generate a unique ID for demo mode
function generateId(): string {
  return `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function useTransactions(month?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["transactions", user?.id, month],
    queryFn: async () => {
      if (!user) return [];

      if (isDemoMode) {
        return getDemoTransactions();
      }

      let query = supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false });

      // Filter by month if provided (format: "2025-01")
      if (month) {
        const startDate = `${month}-01`;
        const endDate = `${month}-31`;
        query = query.gte("date", startDate).lte("date", endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!user,
  });

  const addTransaction = useMutation({
    mutationFn: async (transaction: {
      account_id: string;
      type: TransactionType;
      amount: number;
      currency: Currency;
      description: string;
      date: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode) {
        const newTransaction: Transaction = {
          ...transaction,
          id: generateId(),
          user_id: user.id,
          created_at: new Date().toISOString(),
        };
        const transactions = getDemoTransactions();
        transactions.unshift(newTransaction);
        saveDemoTransactions(transactions);
        return newTransaction;
      }

      const { data, error } = await supabase
        .from("transactions")
        .insert({ ...transaction, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as Transaction;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });

  const updateTransaction = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Transaction> & { id: string }) => {
      if (isDemoMode) {
        const transactions = getDemoTransactions();
        const index = transactions.findIndex((t) => t.id === id);
        if (index !== -1) {
          transactions[index] = { ...transactions[index], ...updates };
          saveDemoTransactions(transactions);
          return transactions[index];
        }
        throw new Error("Transaction not found");
      }

      const { data, error } = await supabase
        .from("transactions")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Transaction;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });

  const deleteTransaction = useMutation({
    mutationFn: async (id: string) => {
      if (isDemoMode) {
        const transactions = getDemoTransactions();
        const filtered = transactions.filter((t) => t.id !== id);
        saveDemoTransactions(filtered);
        return;
      }

      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });

  const bulkDeleteTransactions = useMutation({
    mutationFn: async (ids: string[]) => {
      if (isDemoMode) {
        const transactions = getDemoTransactions();
        const filtered = transactions.filter((t) => !ids.includes(t.id));
        saveDemoTransactions(filtered);
        return;
      }

      const { error } = await supabase
        .from("transactions")
        .delete()
        .in("id", ids);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });

  const bulkAddTransactions = useMutation({
    mutationFn: async (
      transactions: {
        account_id: string;
        type: TransactionType;
        amount: number;
        currency: Currency;
        description: string;
        date: string;
      }[],
    ) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode) {
        const newTransactions: Transaction[] = transactions.map((t) => ({
          ...t,
          id: generateId(),
          user_id: user.id,
          created_at: new Date().toISOString(),
        }));
        const existingTransactions = getDemoTransactions();
        const allTransactions = [...newTransactions, ...existingTransactions];
        saveDemoTransactions(allTransactions);
        return newTransactions;
      }

      const transactionsWithUser = transactions.map((t) => ({
        ...t,
        user_id: user.id,
      }));

      const { data, error } = await supabase
        .from("transactions")
        .insert(transactionsWithUser)
        .select();

      if (error) {
        console.error("Supabase error:", error);
        throw new Error(error.message || "Failed to insert transactions");
      }
      return data as Transaction[];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });

  return {
    transactions: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    bulkDeleteTransactions,
    bulkAddTransactions,
  };
}
