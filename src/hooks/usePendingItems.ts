import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { PendingItem, PendingItemType, Currency } from "../types";

const DEMO_PENDING_ITEMS_KEY = "demo_pending_items";

// Helper to get demo pending items from localStorage
function getDemoPendingItems(): PendingItem[] {
  const stored = localStorage.getItem(DEMO_PENDING_ITEMS_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return [];
}

// Helper to save demo pending items to localStorage
function saveDemoPendingItems(items: PendingItem[]): void {
  localStorage.setItem(DEMO_PENDING_ITEMS_KEY, JSON.stringify(items));
}

// Generate a unique ID for demo mode
function generateId(): string {
  return `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function usePendingItems() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["pending_items", user?.id],
    queryFn: async () => {
      if (!user) return [];

      if (isDemoMode) {
        return getDemoPendingItems();
      }

      const { data, error } = await supabase
        .from("pending_items")
        .select("*")
        .eq("user_id", user.id)
        .order("due_date", { ascending: true });

      if (error) throw error;
      return data as PendingItem[];
    },
    enabled: !!user,
  });

  const addPendingItem = useMutation({
    mutationFn: async (item: {
      type: PendingItemType;
      name: string;
      amount: number;
      currency: Currency;
      due_date: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode) {
        const newItem: PendingItem = {
          ...item,
          id: generateId(),
          user_id: user.id,
          is_completed: false,
          created_at: new Date().toISOString(),
        };
        const items = getDemoPendingItems();
        items.push(newItem);
        // Sort by due date
        items.sort(
          (a, b) =>
            new Date(a.due_date).getTime() - new Date(b.due_date).getTime(),
        );
        saveDemoPendingItems(items);
        return newItem;
      }

      const { data, error } = await supabase
        .from("pending_items")
        .insert({ ...item, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as PendingItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending_items"] });
    },
  });

  const togglePendingItem = useMutation({
    mutationFn: async ({
      id,
      is_completed,
    }: {
      id: string;
      is_completed: boolean;
    }) => {
      if (isDemoMode) {
        const items = getDemoPendingItems();
        const index = items.findIndex((item) => item.id === id);
        if (index !== -1) {
          items[index] = { ...items[index], is_completed };
          saveDemoPendingItems(items);
          return items[index];
        }
        throw new Error("Pending item not found");
      }

      const { data, error } = await supabase
        .from("pending_items")
        .update({ is_completed })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as PendingItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending_items"] });
    },
  });

  const deletePendingItem = useMutation({
    mutationFn: async (id: string) => {
      if (isDemoMode) {
        const items = getDemoPendingItems();
        const filtered = items.filter((item) => item.id !== id);
        saveDemoPendingItems(filtered);
        return;
      }

      const { error } = await supabase
        .from("pending_items")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pending_items"] });
    },
  });

  return {
    pendingItems: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addPendingItem,
    togglePendingItem,
    deletePendingItem,
  };
}
