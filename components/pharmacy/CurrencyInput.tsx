"use client";

import { useState, useRef } from "react";

interface Props {
  value: string;
  onChange: (raw: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
}

function formatTR(raw: string): string {
  if (!raw) return "";
  // Support both . and , as decimal separator
  const normalized = raw.replace(/\./g, "").replace(",", ".");
  const num = parseFloat(normalized);
  if (isNaN(num)) return raw;
  // Format with TR locale: period as thousands, comma as decimal
  return num.toLocaleString("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function toRawNumber(formatted: string): string {
  // Remove thousands separators (periods in TR format), keep decimal comma
  return formatted.replace(/\./g, "").replace(",", ".");
}

export default function CurrencyInput({ value, onChange, placeholder = "0,00", className = "", required }: Props) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayValue = focused ? value : formatTR(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // While typing, allow digits and comma/period
    const raw = e.target.value.replace(/[^0-9,]/g, "");
    onChange(raw);
  };

  const handleBlur = () => {
    setFocused(false);
    // Normalize on blur
    const num = parseFloat(value.replace(",", "."));
    if (!isNaN(num)) onChange(String(num));
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={handleBlur}
        placeholder={placeholder}
        required={required}
        className={className}
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none select-none">₺</span>
    </div>
  );
}
