import { useEffect } from "react";

/**
 * Toggle `modal-open` on document.body (see `src/styles/index.css`).
 */
export function useBodyScrollLock(locked) {
  useEffect(() => {
    if (locked) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
    return () => document.body.classList.remove("modal-open");
  }, [locked]);
}
