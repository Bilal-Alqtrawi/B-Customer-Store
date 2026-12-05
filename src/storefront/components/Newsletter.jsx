import { useSectionT } from "@/storefront/providers/SectionContent";
import { BrandMark } from "@/storefront/ui/Logo";
import { Reveal } from "./experience/Reveal";

export default function Newsletter() {
  const t = useSectionT();
  return (
    <section className="bg-canvas relative overflow-hidden py-28 text-center">
      <BrandMark className="text-gold pointer-events-none absolute start-1/2 top-1/2 w-[28rem] -translate-x-1/2 -translate-y-1/2 opacity-[0.07] rtl:translate-x-1/2" />
      <Reveal className="relative container mx-auto max-w-2xl px-6">
        <span className="text-primary text-xs font-semibold tracking-[0.4em] uppercase">
          {t("home.newsletterEyebrow")}
        </span>
        <h2 className="font-display text-foreground mt-5 text-4xl font-medium sm:text-6xl">
          {t("home.newsletterTitle")}
        </h2>
        <p className="text-muted mx-auto mt-5 max-w-md text-lg">{t("home.newsletterText")}</p>
        <form
          className="border-line-soft focus-within:border-gold mx-auto mt-10 flex max-w-lg items-center gap-2 rounded-full border bg-white/70 p-1.5 ps-6 backdrop-blur transition-colors"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="email"
            required
            placeholder={t("footer.emailPlaceholder")}
            aria-label={t("footer.emailAddress")}
            className="text-foreground placeholder:text-muted/70 min-w-0 flex-1 bg-transparent py-3 outline-none"
          />
          <button className="bg-ink text-ivory hover:bg-primary rounded-full px-7 py-3 text-sm font-bold tracking-[0.15em] uppercase transition-colors duration-500">
            {t("home.join")}
          </button>
        </form>
      </Reveal>
    </section>
  );
}
