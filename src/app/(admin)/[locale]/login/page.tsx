import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/auth/LoginForm";
import { AdminBrand } from "@/components/brand/AdminBrand";
import { BrandMark } from "@/storefront/ui/Logo";

export default async function LoginPage() {
  const t = await getTranslations("adminLogin");

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-ivory lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-32 -start-32 size-[32rem] rounded-full bg-gold/15 blur-[130px]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(201,163,90,0.06)_1px,transparent_1px)] bg-[size:16.66%_100%]" />
        <AdminBrand subtitle={t("panel")} className="relative" />

        <div className="relative flex flex-col items-start gap-10">
          <BrandMark animated className="w-28" />
          <div>
            <h1 className="text-5xl font-medium leading-tight xl:text-6xl">
              {t("headline")}
            </h1>
            <p className="mt-5 max-w-md text-base text-ivory/60">{t("tagline")}</p>
          </div>
        </div>

        <p className="relative font-latin text-sm tracking-[0.35em] text-gold uppercase">
          B · Customer
        </p>
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <AdminBrand subtitle={t("panel")} />
          </div>
          <h2 className="font-display text-4xl font-medium">{t("welcome")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("subtitle")}</p>
          <div className="mt-8">
            <LoginForm />
          </div>
          <p className="mt-10 text-xs text-muted-foreground">{t("staffOnly")}</p>
        </div>
      </main>
    </div>
  );
}
