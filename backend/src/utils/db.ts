// backend/src/utils/db.ts
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

const { SUPABASE_URL, SUPABASE_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env;
const hasSupabaseServiceRole = Boolean(SUPABASE_SERVICE_ROLE_KEY);

// Check for missing Supabase credentials
if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error("Missing Supabase URL or Supabase Key in .env file.");
}

// Create Supabase client for authentication (anon key)
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Create a fresh auth client for request-scoped auth flows like password recovery.
const createSupabaseAuthClient = () => createClient(SUPABASE_URL, SUPABASE_KEY);

// Create Supabase admin client for database operations (service role key)
// Falls back to regular client if service role key is not available
const supabaseAdmin = SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : supabase;

export {
  supabase,
  supabaseAdmin,
  createSupabaseAuthClient,
  hasSupabaseServiceRole,
};
