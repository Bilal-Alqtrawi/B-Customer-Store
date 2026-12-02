import { supabase } from "@/lib/supabase";

export type AdminProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone_number: string | null;
  avatar_url: string | null;
  role: string;
};

export async function getProfile(): Promise<AdminProfile | null> {
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) return null;

  const { data, error } = await supabase
    .from("users")
    .select("id, email, full_name, phone_number, avatar_url, role")
    .eq("id", auth.user.id)
    .single();

  if (error) throw error;

  return data as AdminProfile;
}
