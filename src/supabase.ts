import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Supabase URL and Anon Key are not set. Make sure you have set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as environment variables in your deployment service (e.g., Render.com).");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);