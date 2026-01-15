import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export function Select({
  label,
  error,
  options,
  className = "",
  ...props
}: SelectProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-base font-normal text-white/60 mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          className={`w-full px-4 py-5 bg-[#1d1e20] border border-white/10 rounded-[12px] text-white focus:outline-none focus:border-accent-green transition-colors appearance-none cursor-pointer pr-10 ${error ? "border-accent-red" : ""} ${className}`}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none"
        />
      </div>
      {error && <p className="mt-1.5 text-sm text-accent-red">{error}</p>}
    </div>
  );
}
