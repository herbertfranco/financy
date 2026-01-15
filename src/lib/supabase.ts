import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || "placeholder-key";

// Note: The app will work in demo mode without real Supabase credentials
// For full functionality, set up your Supabase project and add credentials to .env
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Check if we're in demo mode (no real credentials)
export const isDemoMode =
  !import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY;
