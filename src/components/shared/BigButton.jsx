export default function BigButton({ children, onClick, variant = "primary", type = "button", className = "", disabled = false }) {
  const base = "w-full py-3.5 px-6 rounded-full font-display font-bold text-sm tracking-wide transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer";
  const variants = {
    primary:   "bg-[#1F124C] text-white shadow-[0_8px_20px_-6px_rgba(31,18,76,0.45)] hover:bg-[#311F73]",
    lavender:  "bg-[#CBB9FC] text-[#1F124C] hover:bg-[#BCA5FA]",
    success:   "bg-emerald-600 text-white shadow-[0_8px_20px_-6px_rgba(22,163,74,0.4)] hover:bg-emerald-700",
    danger:    "bg-rose-500 text-white shadow-[0_8px_20px_-6px_rgba(244,63,94,0.4)] hover:bg-rose-600",
    secondary: "bg-[#F4F0FF] text-[#1F124C] hover:bg-[#EAE3FF]",
    outline:   "border border-[#D7CBF9] text-[#1F124C] bg-white hover:bg-[#F8F6FF]",
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${variants[variant] || ""} ${className}`}>
      {children}
    </button>
  );
}
