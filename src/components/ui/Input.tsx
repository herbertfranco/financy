import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = "", ...props }: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-base font-normal text-white/60 mb-2">
          {label}
        </label>
      )}
      <input
        className={`w-full px-4 py-5 bg-[#1d1e20] border border-white/10 rounded-[12px] text-white placeholder:text-white/40 focus:outline-none focus:border-accent-green transition-colors [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-60 ${error ? "border-accent-red" : ""} ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-accent-red">{error}</p>}
    </div>
  );
}
