"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminProfile } from "@/features/auth/useAdminProfile";
import { updateProfile } from "@/features/auth/updateProfile";

export default function ProfilePage() {
  const t = useTranslations("profile");
  const { profile } = useAdminProfile();

  const form = useForm({
    defaultValues: { firstName: "", lastName: "", email: "", phone: "" },
  });

  useEffect(() => {
    if (!profile) return;
    const [firstName, ...last] = (profile.full_name || "").split(" ");
    form.reset({
      firstName: firstName || "",
      lastName: last.join(" ") || "",
      email: profile.email || "",
      phone: profile.phone_number || "",
    });
  }, [profile, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      // The sign-in email lives in Supabase Auth; it is shown here but not changed.
      await updateProfile({ ...values, email: profile?.email || values.email });
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveError"));
    }
  });

  const { isSubmitting } = form.formState;

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.9fr]">
        <Card className="surface-premium surface-premium-hover overflow-hidden">
          <CardHeader className="border-b border-border/50 px-6 py-6">
            <div className="flex flex-col gap-1">
              <CardTitle>{t("accountDetails")}</CardTitle>
              <CardDescription>{t("accountDetailsHint")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 px-6 py-6">
            <form onSubmit={onSubmit} className="grid gap-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="firstName">{t("firstName")}</Label>
                  <Input id="firstName" {...form.register("firstName")} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lastName">{t("lastName")}</Label>
                  <Input id="lastName" {...form.register("lastName")} />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="email">{t("email")}</Label>
                  <Input id="email" type="email" dir="ltr" readOnly disabled {...form.register("email")} />
                  <p className="text-muted-foreground text-xs">{t("emailReadOnly")}</p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="phone">{t("phone")}</Label>
                  <Input id="phone" type="tel" dir="ltr" {...form.register("phone")} />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" className="rounded-xl" disabled={isSubmitting}>
                  {isSubmitting ? t("saving") : t("save")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="surface-premium surface-premium-hover h-fit overflow-hidden">
          <CardHeader className="border-b border-border/50 px-6 py-6">
            <CardTitle>{t("preview")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-6 py-6">
            <div className="space-y-2 rounded-3xl bg-muted/60 p-5">
              <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground rtl:tracking-normal">
                {t("administrator")}
              </p>
              <h2 className="text-xl font-semibold leading-tight text-foreground">
                {profile?.full_name || "—"}
              </h2>
            </div>
            <div className="grid gap-3 text-sm text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">{t("email")}</p>
                <p dir="ltr" className="text-start">{profile?.email}</p>
              </div>
              <div>
                <p className="font-medium text-foreground">{t("phone")}</p>
                <p dir="ltr" className="text-start">{profile?.phone_number || "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
