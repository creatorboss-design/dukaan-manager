import { useApp } from "../../contexts/AppContext";
import { tl } from "../../utils/translations";

const STATUS_COLORS = {
  Received:        "bg-[#F4F0FF] text-[#4C2E9C] border border-[#E2DCF8]",
  Diagnosing:      "bg-amber-50 text-amber-700 border border-amber-200",
  "Parts Ordered": "bg-orange-50 text-orange-700 border border-orange-200",
  Repairing:       "bg-indigo-50 text-indigo-700 border border-indigo-200",
  Ready:           "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Delivered:       "bg-[#1F124C] text-white",
};

export default function StatusBadge({ status }) {
  const { lang } = useApp();
  return (
    <span className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap ${STATUS_COLORS[status] || STATUS_COLORS.Received}`}>
      {tl(status, lang)}
    </span>
  );
}
