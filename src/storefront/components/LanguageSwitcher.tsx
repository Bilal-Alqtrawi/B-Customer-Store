import { useLanguage } from "@/storefront/hooks/useLanguage";
import { motion } from "motion/react";

export default function LanguageSwitcher() {
  const { language, changeLanguage } = useLanguage();

  const toggleLanguage = () => {
    const newLang = language === "en" ? "ar" : "en";
    changeLanguage(newLang);
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleLanguage}
      className="nav-pill border-line bg-background/85 text-foreground hover:border-gold hover:bg-ink hover:text-gold flex size-11 items-center justify-center rounded-full border backdrop-blur transition-colors duration-500"
      title={language === "en" ? "Switch to Arabic" : "Switch to English"}
      aria-label={`Switch language to ${language === "en" ? "Arabic" : "English"}`}
    >
      <span
        aria-hidden="true"
        className={
          language === "en"
            ? "font-arabic -mt-1 text-xl leading-none"
            : "font-display text-sm font-semibold tracking-widest"
        }
      >
        {language === "en" ? "ع" : "EN"}
      </span>
      <span className="sr-only">
        {language === "en" ? "Switch to Arabic" : "Switch to English"}
      </span>
    </motion.button>
  );
}
