import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { Subscription, BillingCycle, Currency } from "../types";

const DEMO_SUBSCRIPTIONS_KEY = "demo_subscriptions";

// Helper to get demo subscriptions from localStorage
function getDemoSubscriptions(): Subscription[] {
  const stored = localStorage.getItem(DEMO_SUBSCRIPTIONS_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return [];
}

// Helper to save demo subscriptions to localStorage
function saveDemoSubscriptions(subscriptions: Subscription[]): void {
  localStorage.setItem(DEMO_SUBSCRIPTIONS_KEY, JSON.stringify(subscriptions));
}

// Generate a unique ID for demo mode
function generateId(): string {
  return `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function useSubscriptions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["subscriptions", user?.id],
    queryFn: async () => {
      if (!user) return [];

      if (isDemoMode) {
        return getDemoSubscriptions();
      }

      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .order("name", { ascending: true });

      if (error) throw error;
      return data as Subscription[];
    },
    enabled: !!user,
  });

  const addSubscription = useMutation({
    mutationFn: async (subscription: {
      name: string;
      amount: number;
      currency: Currency;
      billing_cycle: BillingCycle;
      next_billing_date: string;
      icon_url: string | null;
    }) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode) {
        const newSubscription: Subscription = {
          ...subscription,
          id: generateId(),
          user_id: user.id,
          is_active: true,
        };
        const subscriptions = getDemoSubscriptions();
        subscriptions.push(newSubscription);
        saveDemoSubscriptions(subscriptions);
        return newSubscription;
      }

      const { data, error } = await supabase
        .from("subscriptions")
        .insert({ ...subscription, user_id: user.id, is_active: true })
        .select()
        .single();

      if (error) throw error;
      return data as Subscription;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
  });

  const updateSubscription = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Subscription> & { id: string }) => {
      if (isDemoMode) {
        const subscriptions = getDemoSubscriptions();
        const index = subscriptions.findIndex((s) => s.id === id);
        if (index !== -1) {
          subscriptions[index] = { ...subscriptions[index], ...updates };
          saveDemoSubscriptions(subscriptions);
          return subscriptions[index];
        }
        throw new Error("Subscription not found");
      }

      const { data, error } = await supabase
        .from("subscriptions")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Subscription;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
  });

  const deleteSubscription = useMutation({
    mutationFn: async (id: string) => {
      if (isDemoMode) {
        const subscriptions = getDemoSubscriptions();
        const filtered = subscriptions.filter((s) => s.id !== id);
        saveDemoSubscriptions(filtered);
        return;
      }

      const { error } = await supabase
        .from("subscriptions")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
  });

  return {
    subscriptions: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addSubscription,
    updateSubscription,
    deleteSubscription,
  };
}
