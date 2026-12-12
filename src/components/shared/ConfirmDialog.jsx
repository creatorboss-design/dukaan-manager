import Modal from "./Modal";

export default function ConfirmDialog({ open, onClose, onConfirm, title, message }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-[#5E547D] text-sm leading-relaxed mb-6">{message}</p>
      <div className="flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 py-3 rounded-full font-display font-bold text-sm text-[#1F124C] bg-[#F4F0FF] hover:bg-[#EAE3FF] active:scale-95 transition-all"
        >
          Cancel
        </button>
        <button
          onClick={() => { onConfirm(); onClose(); }}
          className="flex-1 py-3 rounded-full font-display font-bold text-sm text-white bg-rose-500 hover:bg-rose-600 shadow-[0_8px_20px_-6px_rgba(244,63,94,0.45)] active:scale-95 transition-all"
        >
          Delete
        </button>
      </div>
    </Modal>
  );
}
