import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Input({ label, type = "text", value, onChange, placeholder, required, className = "", min, max, step }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  return (
    <div className={`mb-3 ${className}`}>
      {label && <label className="block text-xs font-semibold text-[#5E547D] mb-1.5 ml-1">{label}</label>}
      <div className="relative">
        <input
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          min={min}
          max={max}
          step={step}
          className={`w-full border border-[#E5DDFB] rounded-2xl px-4 py-3 text-sm text-[#1F124C] placeholder:text-[#A399C2] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30 focus:border-[#6342D8] bg-[#F8F6FF] transition-all ${isPassword ? "pr-11" : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            tabIndex={-1}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7B7296] hover:text-[#1F124C]"
            title={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}
