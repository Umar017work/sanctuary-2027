import React from 'react';
import { cn, formatSecondaryCurrency, formatUsd } from '../../lib/utils';
import type { UserProfile } from '../../types/diary';

interface CurrencyAmountProps {
  amountUsd: number;
  profile: UserProfile;
  className?: string;
  secondaryClassName?: string;
  showDecimals?: boolean;
  inline?: boolean;
}

export const CurrencyAmount: React.FC<CurrencyAmountProps> = ({
  amountUsd,
  profile,
  className,
  secondaryClassName,
  showDecimals = false,
  inline = false,
}) => {
  const primary = formatUsd(amountUsd, showDecimals);
  const secondary = formatSecondaryCurrency(
    amountUsd,
    profile.secondaryCurrency,
    profile.usdToInr,
    profile.usdToPkr
  );

  return (
    <span className={cn(inline ? 'inline-flex items-baseline gap-1.5' : 'flex flex-col', 'tabular-nums')}>
      <span className={cn('font-mono font-semibold text-primary', className)}>{primary}</span>
      {secondary && (
        <span className={cn('font-mono text-[11px] text-muted', secondaryClassName)}>
          ≈ {secondary}
        </span>
      )}
    </span>
  );
};
