import type { Metadata } from "next";
import en from "@/storefront/i18n/locales/en.json";
import ar from "@/storefront/i18n/locales/ar.json";
import { alternatesFor } from "@/storefront/lib/seo";
import { SUPPORT_EMAIL, type InfoSlug } from "@/storefront/lib/site";
import { BrandMark } from "@/storefront/ui/Logo";
import { getStorePages, getStoreSettings } from "@/server/store-content";
import { parsePageMarkdown, toBlocks } from "@/storefront/lib/markdown-page";
import { pickText } from "@/storefront/lib/store-settings";

interface InfoContent {
  title: string;
  intro: string;
  cta?: string;
  sections: { title: string; body: string }[];
}

/** Text from Store → Pages when published there, otherwise the built-in locale JSON. */
async function content(locale: string, slug: InfoSlug) {
  const pages = (locale === "ar" ? ar : en).pages;
  const builtIn = pages[slug] as InfoContent;
  const row = (await getStorePages())[slug];
  const body = row ? (locale === "ar" ? row.body_ar : row.body_en) : "";
  if (!row || !body.trim()) return { page: builtIn, lastUpdated: pages.lastUpdated };

  const parsed = parsePageMarkdown(body);
  const title = (locale === "ar" ? row.title_ar : row.title_en) || builtIn.title;
  return { page: { ...parsed, title, cta: builtIn.cta }, lastUpdated: pages.lastUpdated };
}

/** Paragraphs and "- " bullets; React escapes the text, no HTML is rendered. */
function Body({ text, className }: { text: string; className: string }) {
  return (
    <div className={`${className} space-y-4`}>
      {toBlocks(text).map((b, i) =>
        b.type === "ul" ? (
          <ul key={i} className="list-disc space-y-2 ps-6">
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.text}</p>
        ),
      )}
    </div>
  );
}

/** Shared `generateMetadata` for the footer pages. */
export async function infoMetadata(
  params: Promise<{ locale: string }>,
  slug: InfoSlug,
): Promise<Metadata> {
  const { locale } = await params;
  const { page } = await content(locale, slug);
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
  const { page, lastUpdated } = await content(locale, slug);
  const isFaq = slug === "faq";
  const { contact } = await getStoreSettings();
  const email = contact.email || SUPPORT_EMAIL;
  const address = pickText(contact.address, locale);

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
          {page.intro && <Body text={page.intro} className="text-ivory/65 mt-6 max-w-2xl text-lg leading-relaxed" />}
        </div>
      </header>

      <div className="container mx-auto max-w-4xl px-6 py-20">
        {isFaq ? (
          <div className="border-line border-t">
            {page.sections.map((s, i) => (
              <details key={i} className="group border-line border-b py-2">
                <summary className="font-display text-foreground hover:text-primary flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-2xl transition-colors">
                  {s.title}
                  <span className="border-line text-gold group-open:bg-ink flex size-10 shrink-0 items-center justify-center rounded-full border text-xl transition-all duration-500 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <Body text={s.body} className="text-muted max-w-2xl pb-6 text-lg leading-relaxed" />
              </details>
            ))}
          </div>
        ) : (
          <div className="grid gap-12">
            {page.sections.map((s, i) => (
              <section key={i} className="border-line grid gap-4 border-t pt-10 md:grid-cols-12">
                <span className="font-display text-gold text-4xl md:col-span-2">0{i + 1}</span>
                <div className="md:col-span-10">
                  <h2 className="text-foreground text-3xl font-medium">{s.title}</h2>
                  <Body text={s.body} className="text-muted mt-4 text-lg leading-relaxed" />
                </div>
              </section>
            ))}
          </div>
        )}

        {page.cta && email && (
          <a
            href={`mailto:${email}`}
            className="bg-ink text-ivory hover:bg-primary mt-16 inline-flex items-center gap-3 rounded-full px-9 py-4 text-sm font-bold tracking-[0.2em] uppercase transition-colors duration-500"
          >
            {page.cta}
            <span className="text-gold normal-case tracking-normal" dir="ltr">
              {email}
            </span>
          </a>
        )}

        {slug === "contact" && (contact.phone || contact.whatsapp || address) && (
          <div className="border-line text-muted mt-12 grid gap-4 border-t pt-8 text-lg">
            {contact.phone && (
              <div dir="ltr" className="rtl:text-end">
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-primary">
                  {contact.phone}
                </a>
              </div>
            )}
            {contact.whatsapp && (
              <div dir="ltr" className="rtl:text-end">
                <a
                  href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-primary"
                >
                  WhatsApp: {contact.whatsapp}
                </a>
              </div>
            )}
            {address && <div>{address}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
