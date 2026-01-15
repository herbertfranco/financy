import { Check } from "lucide-react";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  className = "",
}: CheckboxProps) {
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
      <div
        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
          checked
            ? "bg-accent-green border-accent-green"
            : "bg-white/10 border-white/20"
        }`}
        onClick={() => onChange(!checked)}
      >
        {checked && <Check size={12} className="text-[#163300]" />}
      </div>
      {label && <span className="text-white">{label}</span>}
    </label>
  );
}
