import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import type { Todo } from "../types";

const DEMO_TODOS_KEY = "demo_todos";

// Helper to get demo todos from localStorage
function getDemoTodos(): Todo[] {
  const stored = localStorage.getItem(DEMO_TODOS_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return [];
}

// Helper to save demo todos to localStorage
function saveDemoTodos(todos: Todo[]): void {
  localStorage.setItem(DEMO_TODOS_KEY, JSON.stringify(todos));
}

// Generate a unique ID for demo mode
function generateId(): string {
  return `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function useTodos() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["todos", user?.id],
    queryFn: async () => {
      if (!user) return [];

      if (isDemoMode) {
        return getDemoTodos();
      }

      const { data, error } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Todo[];
    },
    enabled: !!user,
  });

  const addTodo = useMutation({
    mutationFn: async (todo: { title: string; due_date: string | null }) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode) {
        const newTodo: Todo = {
          ...todo,
          id: generateId(),
          user_id: user.id,
          is_completed: false,
          created_at: new Date().toISOString(),
        };
        const todos = getDemoTodos();
        todos.unshift(newTodo);
        saveDemoTodos(todos);
        return newTodo;
      }

      const { data, error } = await supabase
        .from("todos")
        .insert({ ...todo, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as Todo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  const toggleTodo = useMutation({
    mutationFn: async ({
      id,
      is_completed,
    }: {
      id: string;
      is_completed: boolean;
    }) => {
      if (isDemoMode) {
        const todos = getDemoTodos();
        const index = todos.findIndex((t) => t.id === id);
        if (index !== -1) {
          todos[index] = { ...todos[index], is_completed };
          saveDemoTodos(todos);
          return todos[index];
        }
        throw new Error("Todo not found");
      }

      const { data, error } = await supabase
        .from("todos")
        .update({ is_completed })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Todo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  const updateTodo = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Todo> & { id: string }) => {
      if (isDemoMode) {
        const todos = getDemoTodos();
        const index = todos.findIndex((t) => t.id === id);
        if (index !== -1) {
          todos[index] = { ...todos[index], ...updates };
          saveDemoTodos(todos);
          return todos[index];
        }
        throw new Error("Todo not found");
      }

      const { data, error } = await supabase
        .from("todos")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Todo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  const deleteTodo = useMutation({
    mutationFn: async (id: string) => {
      if (isDemoMode) {
        const todos = getDemoTodos();
        const filtered = todos.filter((t) => t.id !== id);
        saveDemoTodos(filtered);
        return;
      }

      const { error } = await supabase.from("todos").delete().eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  return {
    todos: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addTodo,
    toggleTodo,
    updateTodo,
    deleteTodo,
  };
}
