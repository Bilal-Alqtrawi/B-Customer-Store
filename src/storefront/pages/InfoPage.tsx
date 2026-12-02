import type { Metadata } from "next";
import en from "@/storefront/i18n/locales/en.json";
import ar from "@/storefront/i18n/locales/ar.json";
import { alternatesFor } from "@/storefront/lib/seo";
import { SUPPORT_EMAIL, type InfoSlug } from "@/storefront/lib/site";
import { BrandMark } from "@/storefront/ui/Logo";

interface InfoContent {
  title: string;
  intro: string;
  cta?: string;
  sections: { title: string; body: string }[];
}

function content(locale: string, slug: InfoSlug) {
  const pages = (locale === "ar" ? ar : en).pages;
  return { page: pages[slug] as InfoContent, lastUpdated: pages.lastUpdated };
}

/** Shared `generateMetadata` for the footer pages. */
export async function infoMetadata(
  params: Promise<{ locale: string }>,
  slug: InfoSlug,
): Promise<Metadata> {
  const { locale } = await params;
  const { page } = content(locale, slug);
  return { title: page.title, description: page.intro, alternates: alternatesFor(locale, `/${slug}`) };
}

/** Footer pages (contact, FAQ, policies). Server component, text from the store locale JSON. */
export default async function InfoPage({
  params,
  slug,
}: {
  params: Promise<{ locale: string }>;
  slug: InfoSlug;
}) {
  const { locale } = await params;
  const { page, lastUpdated } = content(locale, slug);
  const isFaq = slug === "faq";

  return (
    <div className="bg-background">
      <header className="grain bg-ink text-ivory relative -mt-20 overflow-hidden pt-40 pb-24">
        <BrandMark className="pointer-events-none absolute -end-16 -bottom-24 w-80 opacity-15" />
        <div className="relative container mx-auto max-w-4xl px-6">
          <div className="flex items-center gap-4">
            <span className="bg-gold h-px w-12" />
            <span className="text-gold-soft text-xs font-semibold tracking-[0.4em] uppercase">
              {lastUpdated}
            </span>
          </div>
          <h1 className="font-display mt-6 text-5xl font-medium sm:text-7xl">{page.title}</h1>
          <p className="text-ivory/65 mt-6 max-w-2xl text-lg leading-relaxed">{page.intro}</p>
        </div>
      </header>

      <div className="container mx-auto max-w-4xl px-6 py-20">
        {isFaq ? (
          <div className="border-line border-t">
            {page.sections.map((s) => (
              <details key={s.title} className="group border-line border-b py-2">
                <summary className="font-display text-foreground hover:text-primary flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-2xl transition-colors">
                  {s.title}
                  <span className="border-line text-gold group-open:bg-ink flex size-10 shrink-0 items-center justify-center rounded-full border text-xl transition-all duration-500 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="text-muted max-w-2xl pb-6 text-lg leading-relaxed">{s.body}</p>
              </details>
            ))}
          </div>
        ) : (
          <div className="grid gap-12">
            {page.sections.map((s, i) => (
              <section key={s.title} className="border-line grid gap-4 border-t pt-10 md:grid-cols-12">
                <span className="font-display text-gold text-4xl md:col-span-2">0{i + 1}</span>
                <div className="md:col-span-10">
                  <h2 className="text-foreground text-3xl font-medium">{s.title}</h2>
                  <p className="text-muted mt-4 text-lg leading-relaxed">{s.body}</p>
                </div>
              </section>
            ))}
          </div>
        )}

        {page.cta && (
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="bg-ink text-ivory hover:bg-primary mt-16 inline-flex items-center gap-3 rounded-full px-9 py-4 text-sm font-bold tracking-[0.2em] uppercase transition-colors duration-500"
          >
            {page.cta}
            <span className="text-gold normal-case tracking-normal" dir="ltr">
              {SUPPORT_EMAIL}
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
