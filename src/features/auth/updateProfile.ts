import { supabase } from "@/lib/supabase";

export type AdminProfileValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
};

export async function updateProfile(values: AdminProfileValues) {
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) return;

  const { error } = await supabase
    .from("users")
    .update({
      full_name: `${values.firstName} ${values.lastName}`,
      email: values.email,
      phone_number: values?.phone || "",
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.user.id);

  if (error) throw error;
}
