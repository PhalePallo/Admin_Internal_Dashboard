// backend/src/utils/db.ts
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

const { MOBILE_SUPABASE_URL, MOBILE_SUPABASE_SERVICE_ROLE_KEY } = process.env;

// Check for missing Supabase credentials
if (!MOBILE_SUPABASE_URL || !MOBILE_SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing Supabase URL or Supabase Key in .env file.");
}

// Create Supabase client for authentication (anon key)
const supabase = createClient(MOBILE_SUPABASE_URL, MOBILE_SUPABASE_SERVICE_ROLE_KEY);

// Create Supabase admin client for database operations (service role key)
const supabaseMobile = MOBILE_SUPABASE_SERVICE_ROLE_KEY
  ? createClient(MOBILE_SUPABASE_URL, MOBILE_SUPABASE_SERVICE_ROLE_KEY)
  : supabase;

export { supabase, supabaseMobile };

