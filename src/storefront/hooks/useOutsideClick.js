import { useEffect, useRef } from "react";

/**
 * Calls `handler` on a click outside the returned ref. `enabled = false` attaches nothing:
 * a product grid has one modal per card, and each kept a document listener even while closed.
 */
export function useOutsideClick(handler, listenCapturing = true, enabled = true) {
  const ref = useRef();
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(
    function () {
      if (!enabled) return;
      function handleClick(e) {
        if (ref.current && !ref.current.contains(e.target)) {
          handlerRef.current();
        }
      }

      document.addEventListener("click", handleClick, listenCapturing);

      return () =>
        document.removeEventListener("click", handleClick, listenCapturing);
    },
    [enabled, listenCapturing],
  );

  return ref;
}
