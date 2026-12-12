export default function Select({ label, value, onChange, options, required, className = "" }) {
  return (
    <div className={`mb-3 ${className}`}>
      {label && <label className="block text-xs font-semibold text-[#5E547D] mb-1.5 ml-1">{label}</label>}
      <select
        value={value}
        onChange={onChange}
        required={required}
        className="w-full border border-[#E5DDFB] rounded-2xl px-4 py-3 text-sm text-[#1F124C] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30 focus:border-[#6342D8] bg-[#F8F6FF] transition-all"
      >
        <option value="">-- Select --</option>
        {options.map((o) => (
          <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
        ))}
      </select>
    </div>
  );
}
