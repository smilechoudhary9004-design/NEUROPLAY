export interface AvatarPreset {
  id: string;
  label: string;
  gradient: string;
  accent: string;
  glyph: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'violet-prism',
    label: 'Violet Prism',
    gradient: 'linear-gradient(135deg, #4C1D95 0%, #9B5CF6 100%)',
    accent: '#E9D5FF',
    glyph: '◆',
  },
  {
    id: 'cyan-pulse',
    label: 'Cyan Pulse',
    gradient: 'linear-gradient(135deg, #1A334A 0%, #27E6EC 100%)',
    accent: '#ECFEFF',
    glyph: '◈',
  },
  {
    id: 'jade-orbit',
    label: 'Jade Orbit',
    gradient: 'linear-gradient(135deg, #064E3B 0%, #18A387 100%)',
    accent: '#D1FAE5',
    glyph: '◎',
  },
  {
    id: 'azure-node',
    label: 'Azure Node',
    gradient: 'linear-gradient(135deg, #1E536E 0%, #5AA5CD 100%)',
    accent: '#E0F2FE',
    glyph: '⬡',
  },
  {
    id: 'indigo-star',
    label: 'Indigo Star',
    gradient: 'linear-gradient(135deg, #1E1B4B 0%, #6F71A1 100%)',
    accent: '#E0E7FF',
    glyph: '✦',
  },
  {
    id: 'aurora-hex',
    label: 'Aurora Hex',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #18A387 100%)',
    accent: '#F0FDF4',
    glyph: '⬢',
  },
];

export function getAvatarPreset(avatarId?: string): AvatarPreset {
  return AVATAR_PRESETS.find((preset) => preset.id === avatarId) ?? AVATAR_PRESETS[0];
}
