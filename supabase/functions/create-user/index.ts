import { createClient } from "npm:@supabase/supabase-js@2";

import { handleCreateUser } from "./handler.ts";

// Supabase define estas dos variables en toda Edge Function. La clave de servicio nunca sale
// de aquí.
const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

Deno.serve((req) => handleCreateUser(req, admin));
