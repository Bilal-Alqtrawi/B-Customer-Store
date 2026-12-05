import { cloneElement, createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";
import { useOutsideClick } from "../hooks/useOutsideClick";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { HiXMark } from "react-icons/hi2";
import { motion, AnimatePresence } from "motion/react";

const ModalContext = createContext();

function ProductModal({ children }) {
  const [openName, setOpenName] = useState("");
  const close = () => setOpenName("");
  const open = setOpenName;

  useBodyScrollLock(Boolean(openName));

  return (
    <ModalContext.Provider value={{ openName, close, open }}>
      {children}
    </ModalContext.Provider>
  );
}

function Open({ children, opens: opensWindowName }) {
  const { open } = useContext(ModalContext);
  return cloneElement(children, { onClick: () => open(opensWindowName) });
}

function Window({ children, name }) {
  const { openName, close } = useContext(ModalContext);
  const ref = useOutsideClick(close, true, name === openName);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {name === openName && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.5,
            }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={close}
          />

          {/* Flex centering (not left/right + translate): fixed boxes with left+right+width
              are over-constrained, and in RTL the browser drops `left`, pushing the modal off-screen.
              Phones get a bottom sheet. */}
          <motion.div
            key="panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
          >
          <motion.div
            ref={ref}
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            className="bg-background pointer-events-auto relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] shadow-2xl md:max-h-[90dvh] md:max-w-4xl md:rounded-[1.75rem]"
          >
            <div className="mx-auto my-3 h-1.5 w-12 rounded-full bg-gray-300 md:hidden" />

            <button
              aria-label="Close"
              className="bg-ink/5 text-foreground hover:bg-ink hover:text-ivory absolute end-4 top-4 z-10 cursor-pointer rounded-full p-2 transition-colors"
              onClick={close}
            >
              <HiXMark className="size-5" />
            </button>

            <div className="flex-grow overflow-y-auto px-6 pb-6">
              {cloneElement(children, { onCloseModal: close })}
            </div>
          </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

ProductModal.Open = Open;
ProductModal.Window = Window;

export default ProductModal;
