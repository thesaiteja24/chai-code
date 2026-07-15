import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

import { env, hasSupabaseEnv } from "./env";
import type { Database } from "@/types/database";

const supabaseUrl = hasSupabaseEnv ? env.supabaseUrl : "https://placeholder.supabase.co";
const supabaseAnonKey = hasSupabaseEnv ? env.supabaseAnonKey : "placeholder-anon-key";

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});
