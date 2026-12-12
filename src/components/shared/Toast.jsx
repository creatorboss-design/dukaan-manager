import { CheckCircle2, AlertCircle, Info } from "lucide-react";

export default function Toast({ message, type }) {
  const styles = {
    success: "bg-[#1F124C] text-white border-[#6342D8]/40",
    error: "bg-rose-600 text-white border-rose-400/40",
    info: "bg-[#EAE3FF] text-[#1F124C] border-[#CBB9FC]",
  };

  const icons = {
    success: <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />,
    error: <AlertCircle size={18} className="text-rose-200 shrink-0" />,
    info: <Info size={18} className="text-[#6342D8] shrink-0" />,
  };

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-xl backdrop-blur-md animate-pop-in ${styles[type] || styles.info}`}>
      {icons[type] || icons.info}
      <p className="text-xs sm:text-sm font-semibold">{message}</p>
    </div>
  );
}
