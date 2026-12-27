/**
 * Centralized branding & site configuration for NEUROPLAY.
 */
export const BRAND = {
  name: 'NEUROPLAY',
  tagline: 'THINK SMARTER. PLAY TOGETHER.',
  shortDescription:
    'A social multiplayer brain gaming platform combining General Knowledge, Math, English, Word Puzzles, Memory, Logical Reasoning, and real-time voice chat.',
  contactEmail: 'smilechoudhary9004@gmail.com',
  projectContext: 'University Major Project',
  copyrightYear: new Date().getFullYear(),
} as const;

export const PRIMARY_NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Games', path: '/games' },
  { label: 'About Us', path: '/about' },
  { label: 'Contact', path: '/contact' },
] as const;

export const LEGAL_LINKS = [
  { label: 'Terms & Conditions', path: '/terms' },
  { label: 'Privacy Policy', path: '/privacy' },
] as const;
