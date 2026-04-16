import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const { DIRECTORY_SUPABASE_URL, DIRECTORY_SUPABASE_SERVICE_ROLE_KEY } = process.env;

const hasDirectorySupabaseConfig = Boolean(
  DIRECTORY_SUPABASE_URL && DIRECTORY_SUPABASE_SERVICE_ROLE_KEY
);

const supabaseDirectory = hasDirectorySupabaseConfig
  ? createClient(DIRECTORY_SUPABASE_URL!, DIRECTORY_SUPABASE_SERVICE_ROLE_KEY!)
  : null;

export { hasDirectorySupabaseConfig, supabaseDirectory };
