import React from 'react';
import {
  BookOpen,
  Compass,
  Flame,
  HeartPulse,
  MoonStar,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { PillarIconName } from '../../types/diary';

export const PILLAR_ICON_OPTIONS: { value: PillarIconName; label: string }[] = [
  { value: 'moon', label: 'Faith / Moon' },
  { value: 'heart', label: 'Health' },
  { value: 'trending', label: 'Trading / Career' },
  { value: 'book', label: 'Reading / Mind' },
  { value: 'wallet', label: 'Money / Wealth' },
  { value: 'target', label: 'Target' },
  { value: 'flame', label: 'Energy / Flame' },
  { value: 'compass', label: 'Direction' },
  { value: 'sparkles', label: 'Growth' },
  { value: 'shield', label: 'Discipline' },
];

export const PillarIcon: React.FC<{
  name: PillarIconName;
  className?: string;
  style?: React.CSSProperties;
}> = ({ name, className = 'h-4 w-4', style }) => {
  const props = { className, style };
  switch (name) {
    case 'moon':
      return <MoonStar {...props} />;
    case 'heart':
      return <HeartPulse {...props} />;
    case 'trending':
      return <TrendingUp {...props} />;
    case 'book':
      return <BookOpen {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    case 'target':
      return <Target {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'sparkles':
    default:
      return <Sparkles {...props} />;
  }
};
