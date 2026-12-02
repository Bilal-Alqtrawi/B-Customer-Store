"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { getAuthErrorKind } from "@/lib/auth-errors";

// Messages are adminLogin.* keys, translated at render time.
const loginSchema = z.object({
  email: z.string().trim().min(1, "emailRequired").email("invalidEmail"),
  password: z.string().min(1, "passwordRequired"),
});

type LoginValues = z.infer<typeof loginSchema>;

/** Form-level error: an adminLogin.* key. */
type ServerError = "notStaff" | `errors.${"invalidCredentials" | "emailNotConfirmed" | "rateLimited" | "network" | "unknown"}`;

const KNOWN_KINDS = ["invalidCredentials", "emailNotConfirmed", "rateLimited", "network"] as const;

interface LoginFormProps {
  onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const t = useTranslations("adminLogin");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<ServerError | null>(null);
  const router = useRouter();
  const params = useParams() as { locale?: string } | null;
  const locale = params?.locale ?? "en";

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async ({ email, password }: LoginValues) => {
    setIsLoading(true);
    setServerError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        const kind = getAuthErrorKind(error);
        if (kind === "invalidCredentials") {
          form.setError("email", { type: "server", message: "" });
          form.setError("password", { type: "server", message: "" }, { shouldFocus: true });
        }
        setServerError(`errors.${(KNOWN_KINDS as readonly string[]).includes(kind) ? kind : "unknown"}` as ServerError);
        return;
      }

      // The middleware only lets admin/staff into /dashboard. Check here so a
      // customer gets a clear message instead of a silent redirect to the store.
      const { data: profile } = await supabase
        .from("users")
        .select("role, full_name")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.role !== "admin" && profile?.role !== "staff") {
        await supabase.auth.signOut();
        form.setError("email", { type: "server", message: "" }, { shouldFocus: true });
        setServerError("notStaff");
        return;
      }

      const name = profile.full_name?.split(" ")[0];
      toast.success(name ? t("welcomeName", { name }) : t("success"));
      onSuccess?.();
      router.push(`/${locale}/dashboard`);
      router.refresh();
    } catch (error) {
      console.error(error);
      setServerError("errors.network");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        onChange={() => serverError && setServerError(null)}
        className="space-y-5"
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{t(serverError)}</p>
          </div>
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>{t("email")}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="admin@example.com"
                  className="h-11 rounded-xl"
                  aria-invalid={fieldState.invalid || undefined}
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              {fieldState.error?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {t(fieldState.error.message)}
                </p>
              )}
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>{t("password")}</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder={t("passwordPlaceholder")}
                    className="h-11 rounded-xl pe-11"
                    aria-invalid={fieldState.invalid || undefined}
                    {...field}
                    disabled={isLoading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute end-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </FormControl>
              {fieldState.error?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {t(fieldState.error.message)}
                </p>
              )}
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="h-11 w-full rounded-full bg-ink text-ivory tracking-[0.15em] uppercase hover:bg-primary dark:bg-gold dark:text-ink dark:hover:bg-gold-soft"
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
          {isLoading ? t("signingIn") : t("signIn")}
        </Button>
      </form>
    </Form>
  );
}
