/**
 * Lite mode = weak phones (e.g. Galaxy J6: 2 GB reported memory, slow GPU). Decided once per tab
 * by LITE_SCRIPT in the store <head>, which adds `html.lite` before the first paint, so CSS can
 * switch off costly effects (store.css "Lite mode") and JS can skip scroll-linked work.
 * Test on a desktop with `?lite=1` (and `?lite=0` to go back); the choice is kept for the tab.
 */
export const LITE_SCRIPT = `try{var d=document.documentElement,n=navigator,q=new URLSearchParams(location.search).get("lite");if(q==="1"||q==="0")sessionStorage.setItem("bc-lite",q);var f=sessionStorage.getItem("bc-lite");var weak=(n.deviceMemory||8)<=2||(n.hardwareConcurrency||8)<=4||!!(n.connection&&n.connection.saveData)||matchMedia("(prefers-reduced-motion: reduce)").matches;if(f==="1"||(f!=="0"&&weak))d.classList.add("lite")}catch(e){}`;
