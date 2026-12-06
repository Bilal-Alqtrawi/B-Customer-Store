import { BrandMark } from "@/storefront/ui/Logo";

/**
 * Runs before paint (root layout <head>). The intro plays only when the first page of the tab is
 * the home page; every other case gets `html.intro-seen`, which hides it.
 */
// Weak devices (<= 4 cores, <= 2 GB RAM, or data saver) skip the curtain: on them it only
// delays the first readable content by ~2 s.
export const INTRO_SCRIPT = `try{var h=document.documentElement,n=navigator,home=location.pathname.split("/").filter(Boolean).length===1,weak=(n.hardwareConcurrency||8)<=4||(n.deviceMemory||8)<=2||(n.connection&&n.connection.saveData);if(sessionStorage.getItem("bc-intro")||!home||weak){h.classList.add("intro-seen")}else{h.classList.add("intro-play");setTimeout(function(){h.classList.add("intro-seen")},2200);setTimeout(function(){h.classList.remove("intro-play")},4000)}sessionStorage.setItem("bc-intro","1")}catch(e){}`;

/**
 * Opening curtain: the logo draws itself, the wordmark fades in, then the curtain lifts.
 * Pure CSS (see `.intro` in store.css), so it leaves on time even if JS is slow. Server component.
 */
export default function Intro() {
  return (
    <div
      aria-hidden="true"
      className="intro grain bg-ink fixed inset-0 z-[200] flex flex-col items-center justify-center gap-8"
    >
      <BrandMark animated className="w-24 sm:w-28" />
      <div className="intro-word flex flex-col items-center gap-2" dir="ltr">
        <span className="text-ivory font-latin text-xl tracking-[0.32em] uppercase sm:text-2xl">
          B · Customer
        </span>
      </div>
    </div>
  );
}
