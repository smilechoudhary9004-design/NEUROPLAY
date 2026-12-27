import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface FloatingInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  id: string;
  label: string;
  isPassword?: boolean;
}

/**
 * Glassmorphism input with smooth floating label, animated focus border,
 * and optional password visibility toggle.
 */
export function FloatingInput({
  id,
  label,
  isPassword = false,
  type = 'text',
  className = '',
  value,
  ...rest
}: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value);
  const floated = focused || hasValue;
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        type={resolvedType}
        value={value}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        placeholder=" "
        className={`peer h-12 w-full rounded-xl border bg-[#0B0714]/82 px-4 pt-4 pb-1 text-sm text-[#F1EFFA] transition-all duration-200 focus:outline-none ${
          isPassword ? 'pr-11' : ''
        } ${
          focused
            ? 'border-[#27E6EC]/85 shadow-[0_0_0_3px_rgba(39,230,236,0.14),0_0_18px_rgba(155,92,246,0.22)]'
            : 'border-[#6F71A1]/34 hover:border-[#9B5CF6]/55'
        }`}
        {...rest}
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-4 origin-left transition-all duration-200 ${
          floated
            ? 'top-1.5 text-[10px] font-medium tracking-wide text-[#27E6EC]'
            : 'top-1/2 -translate-y-1/2 text-xs text-[#8E89A8]'
        }`}
      >
        {label}
      </label>

      {/* Animated neon bottom underline */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-3 bottom-0 left-3 h-[2px] rounded-full transition-transform duration-300 ${
          focused ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
        }`}
        style={{
          background: 'linear-gradient(90deg, #9B5CF6 0%, #27E6EC 100%)',
        }}
      />

      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-[#8E89A8] transition-colors hover:text-[#27E6EC]"
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
