import { getAvatarPreset } from '@/src/config/avatars';

interface AvatarBadgeProps {
  avatarId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onlineStatus?: 'online' | 'offline' | 'in-game';
  showStatus?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-sm rounded-lg',
  md: 'h-10 w-10 text-base rounded-xl',
  lg: 'h-12 w-12 text-lg rounded-xl',
  xl: 'h-20 w-20 text-3xl rounded-2xl',
} as const;

export function AvatarBadge({
  avatarId,
  size = 'md',
  onlineStatus,
  showStatus = false,
}: AvatarBadgeProps) {
  const preset = getAvatarPreset(avatarId);
  const statusColor =
    onlineStatus === 'online'
      ? 'bg-[#18A387]'
      : onlineStatus === 'in-game'
        ? 'bg-[#27E6EC]'
        : 'bg-[#6F71A1]/65';

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`flex items-center justify-center border border-white/15 font-bold shadow-md ${SIZE_CLASSES[size]}`}
        style={{
          background: preset.gradient,
          color: preset.accent,
        }}
        aria-hidden="true"
      >
        {preset.glyph}
      </div>
      {showStatus && onlineStatus && (
        <span
          title={onlineStatus}
          className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#0B0714] ${statusColor}`}
        />
      )}
    </div>
  );
}
