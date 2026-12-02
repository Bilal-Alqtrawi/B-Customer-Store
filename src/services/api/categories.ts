import { supabase } from "@/lib/supabase";
import type { Category } from "@/types/commerce";
import { handleSupabaseError } from "@/lib/api";
import { removeImages, uploadImage } from "./storage";

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

// Get
export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name");

  if (error) {
    handleSupabaseError(error, "Failed to fetch categories");
  }

  return data || [];
}
// Create
export async function createCategory(input: {
  name: string;
  title_ar?: string;
  slug: string;
  description: string;
  is_active: boolean;
  imageFile?: File;
}): Promise<Category> {
  const imageUrl = input.imageFile ? await uploadImage("categories", input.imageFile) : null;

  const { data, error } = await supabase
    .from("categories")
    .insert({
      name: input.name,
      title_en: input.name,
      title_ar: input.title_ar?.trim() || null,
      slug: input.slug || generateSlug(input.name),
      description: input.description,
      image_url: imageUrl,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    await removeImages("categories", [imageUrl]);
    handleSupabaseError(error, "Failed to create category");
  }
  return data;
}

// Update: the slug only changes when one is passed (keeps store URLs stable).
export async function updateCategory(input: {
  id: string;
  name: string;
  /** Leave undefined to keep the current Arabic title. */
  title_ar?: string;
  slug?: string;
  description: string;
  is_active: boolean;
  imageFile?: File;
  currentImageUrl?: string | null;
}): Promise<void> {
  const imageUrl = input.imageFile
    ? await uploadImage("categories", input.imageFile)
    : (input.currentImageUrl ?? null);

  const { error } = await supabase
    .from("categories")
    .update({
      name: input.name,
      title_en: input.name,
      ...(input.title_ar !== undefined ? { title_ar: input.title_ar.trim() || null } : {}),
      ...(input.slug ? { slug: input.slug } : {}),
      description: input.description,
      image_url: imageUrl,
      is_active: input.is_active,
    })
    .eq("id", input.id);

  if (error) {
    if (input.imageFile) await removeImages("categories", [imageUrl]);
    handleSupabaseError(error, "Failed to update category");
  }
  if (input.imageFile && input.currentImageUrl) {
    await removeImages("categories", [input.currentImageUrl]);
  }
}
// Delete
export async function deleteCategory(id: string): Promise<void> {
  const { error, count } = await supabase
    .from("categories")
    .delete({ count: "exact" })
    .eq("id", id);

  if (error) {
    handleSupabaseError(error, "Failed to delete category");
  }

  if (count === 0) {
    throw new Error(
      "No category was deleted — check RLS policies (DELETE permission denied or row not matched).",
    );
  }
}
