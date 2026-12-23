import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { pushModal, popModal } from "../../hooks/useModalBackStack";

export default function Modal({ open, onClose, title, children, zClass = "z-[100]" }) {
  useEffect(() => {
    if (!open) return;
    pushModal(onClose);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      popModal(onClose);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zClass} flex items-center justify-center bg-[#1F124C]/55 backdrop-blur-xs p-3 sm:p-5 animate-modal-backdrop`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Dialog"}
        className="bg-[#EAE3FF] w-full max-w-md sm:max-w-lg max-h-[88dvh] flex flex-col rounded-[2rem] overflow-hidden shadow-[0_24px_60px_-12px_rgba(31,18,76,0.45)] border border-white/60 animate-modal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center px-5 py-4 shrink-0">
          <h2 className="text-base sm:text-lg font-display font-extrabold text-[#1F124C] truncate pr-2">
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white text-[#1F124C] flex items-center justify-center shadow-sm hover:bg-[#F4F0FF] active:scale-90 transition-all shrink-0"
          >
            <X size={16} />
          </button>
        </div>
        <div className="bg-white rounded-t-[1.75rem] p-5 overflow-y-auto flex-1 overscroll-contain">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
