import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/src/components/ThemeContext';

interface ThemeToggleProps {
  variant?: 'compact' | 'segmented';
}

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Moon }> = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
];

export function ThemeToggle({ variant = 'compact' }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, cycleTheme } = useTheme();

  if (variant === 'segmented') {
    return (
      <div
        role="radiogroup"
        aria-label="Color theme"
        className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#6F71A1]/28 bg-[#0B0714]/70 p-1.5"
      >
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(opt.value)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-all ${
                active
                  ? 'btn-neon-primary text-white'
                  : 'text-[#A39FBD] hover:text-[#F1EFFA]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const CurrentIcon = theme === 'system' ? Monitor : resolvedTheme === 'light' ? Sun : Moon;
  const label =
    theme === 'system'
      ? `Theme: System (${resolvedTheme})`
      : theme === 'light'
        ? 'Theme: Light'
        : 'Theme: Dark';

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`${label} — click to switch`}
      aria-label={`${label}. Click to cycle theme`}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#6F71A1]/28 bg-[#120C1F] text-[#D0CCE6] transition-colors hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
    >
      <CurrentIcon className="h-4 w-4" />
    </button>
  );
}
