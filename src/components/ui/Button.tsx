import React from 'react';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-amber-400 text-obsidian-950 hover:bg-amber-300 shadow-[0_0_24px_-6px_rgba(229,188,94,0.55)] font-semibold',
  secondary:
    'bg-surface-muted text-primary hover:opacity-90 border border-subtle font-medium',
  outline:
    'border border-strong bg-transparent text-primary hover:bg-surface-muted font-medium',
  ghost: 'bg-transparent text-secondary hover:bg-surface-muted hover:text-primary font-medium',
  danger:
    'bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 font-medium',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}) => {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
};

export const inputClass =
  'w-full rounded-xl border border-subtle bg-surface-muted/60 px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/15 transition';

export const labelClass = 'mb-1.5 block text-xs font-medium text-secondary';
