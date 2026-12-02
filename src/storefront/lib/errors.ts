import type { PostgrestError } from "@supabase/supabase-js";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function handleSupabaseError(error: PostgrestError | Error, context: string): never {
  console.error(`[${context}]`, error);

  const pgError = error as PostgrestError;

  if (pgError.code === "PGRST116") {
    throw new AppError("Resource not found.", pgError.code);
  }
  if (pgError.code === "23505") {
    throw new AppError("A record with this information already exists.", pgError.code);
  }
  if (pgError.code === "23503") {
    throw new AppError("This operation violates a data relationship.", pgError.code);
  }
  if (error.message?.includes("fetch") || error.message?.includes("network")) {
    throw new AppError("Network error. Please check your connection and try again.");
  }

  throw new AppError(error.message || `An error occurred: ${context}`);
}
