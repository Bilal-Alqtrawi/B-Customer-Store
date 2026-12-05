import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { scrollToTop } from "@/storefront/components/experience/SmoothScroll";
import { ArrowUpIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import StoreLogo from "../ui/StoreLogo";
import { useStoreSettings } from "@/storefront/providers/StoreSettingsProvider";
import { storeName } from "@/storefront/lib/store-settings";
import { Link } from "@/storefront/lib/router";
import { Reveal } from "./experience/Reveal";

const COLUMNS = [
  {
    title: "footer.shop",
    links: [
      { name: "footer.home", href: "/" },
      { name: "footer.allProducts", href: "/products" },
      { name: "footer.cart", href: "/cart" },
      { name: "footer.trackOrder", href: "/orders" },
    ],
  },
  {
    title: "footer.support",
    links: [
      { name: "footer.contactUs", href: "/contact" },
      { name: "footer.faq", href: "/faq" },
      { name: "footer.shippingPolicy", href: "/shipping" },
      { name: "footer.trackOrder", href: "/orders" },
    ],
  },
  {
    title: "footer.legal",
    links: [
      { name: "footer.privacy", href: "/privacy" },
      { name: "footer.terms", href: "/terms" },
      { name: "footer.refundPolicy", href: "/refunds" },
    ],
  },
];

/** Social links from Store → Settings; only the filled ones are shown. */
const SOCIAL = [
  { key: "instagram", label: "Instagram", icon: FaInstagram },
  { key: "facebook", label: "Facebook", icon: FaFacebookF },
  { key: "tiktok", label: "TikTok", icon: FaTiktok },
  { key: "x", label: "X", icon: FaXTwitter },
];

/** wa.me wants digits only (international format, no +). */
const whatsappUrl = (n) => `https://wa.me/${n.replace(/\D/g, "")}`;

function Footer() {
  const { t, i18n } = useTranslation();
  const settings = useStoreSettings();
  const socials = [
    ...SOCIAL.filter((s) => settings.socials[s.key]).map((s) => ({ ...s, href: settings.socials[s.key] })),
    ...(settings.contact.whatsapp
      ? [{ key: "whatsapp", label: "WhatsApp", icon: FaWhatsapp, href: whatsappUrl(settings.contact.whatsapp) }]
      : []),
  ];

  return (
    <footer className="grain bg-ink text-ivory relative overflow-hidden">
      <div className="relative container mx-auto px-6 pt-24 lg:px-8">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <Link to="/" className="group inline-flex">
              <StoreLogo onDark />
            </Link>
            <p className="font-display text-ivory/70 mt-8 max-w-sm text-2xl leading-snug italic">
              {t("footer.tagline")}
            </p>
            <div className="mt-8 flex gap-3">
              {socials.map(({ label, icon: Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="border-ivory/15 text-ivory/70 hover:border-gold hover:bg-gold hover:text-ink flex size-11 items-center justify-center rounded-full border transition-all duration-500"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </Reveal>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            {COLUMNS.map((col, i) => (
              <Reveal key={col.title} delay={0.1 * (i + 1)}>
                <h3 className="text-gold text-xs font-semibold tracking-[0.35em] uppercase">
                  {t(col.title)}
                </h3>
                <ul className="mt-6 space-y-4">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        to={link.href}
                        className="group text-ivory/65 hover:text-ivory inline-flex items-center gap-2 transition-colors duration-300"
                      >
                        <span className="bg-gold h-px w-0 transition-all duration-500 group-hover:w-4" />
                        {t(link.name)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="border-ivory/10 mt-20 flex flex-col items-center justify-between gap-6 border-t py-8 md:flex-row">
          <p className="text-ivory/50 text-sm">
            {t("footer.rights", { year: new Date().getFullYear(), name: storeName(settings, i18n.language) })}
          </p>
          <button
            type="button"
            onClick={() => scrollToTop(true)}
            className="group text-ivory/60 hover:text-gold inline-flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase transition-colors"
          >
            {t("footer.backToTop")}
            <span className="border-ivory/20 group-hover:border-gold flex size-10 items-center justify-center rounded-full border transition-all duration-500 group-hover:-translate-y-1">
              <ArrowUpIcon className="size-4" />
            </span>
          </button>
        </div>
      </div>

      {/* Giant outlined wordmark */}
      <div aria-hidden="true" className="pointer-events-none -mb-[0.22em] select-none" dir="ltr">
        <p className="font-latin text-outline truncate text-center text-[clamp(3rem,15vw,19vw)] leading-none font-semibold tracking-tight uppercase">
          {/* Store name from Store → Settings (Latin name: the outline font has no Arabic). */}
          {settings.name.en || "B·Customer"}
        </p>
      </div>
    </footer>
  );
}

export default Footer;
