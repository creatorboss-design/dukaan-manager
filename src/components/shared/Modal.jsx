import { useEffect } from "react";
import { X } from "lucide-react";
import { pushModal, popModal } from "../../hooks/useModalBackStack";

export default function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    pushModal(onClose);
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      popModal(onClose);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F124C]/45 backdrop-blur-xs p-0 sm:p-4 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="bg-[#EAE3FF] w-full sm:max-w-lg rounded-t-[2rem] sm:rounded-[2rem] overflow-hidden shadow-2xl border border-white/60 animate-modal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center px-5 py-4">
          <h2 className="text-lg font-display font-extrabold text-[#1F124C]">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white text-[#1F124C] flex items-center justify-center shadow-sm hover:bg-[#F4F0FF] active:scale-90 transition-all"
          >
            <X size={16} />
          </button>
        </div>
        <div className="bg-white rounded-t-[1.75rem] p-5 max-h-[82vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
