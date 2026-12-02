import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
// const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Cookie-based session so the middleware (server) can see who is logged in.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

// For server-side operations with service role
/* export const supabaseAdmin = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
 */
