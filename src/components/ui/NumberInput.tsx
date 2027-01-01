import React, { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';

interface NumberInputProps {
  value: number | undefined;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: string | number;
  placeholder?: string;
  className?: string;
  required?: boolean;
  allowEmpty?: boolean;
  onEmptyChange?: (isEmpty: boolean) => void;
}

/**
 * Ergonomic numeric input that never traps a leading "0" when editing.
 * - Shows empty field with placeholder "0" when value is 0 (if not focused with typed "0")
 * - Auto-selects existing text on focus for instant overwrite
 * - Lets you freely backspace, clear, or type decimals like "0.5"
 */
export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step = 'any',
  placeholder = '0',
  className,
  required,
  allowEmpty = false,
  onEmptyChange,
}) => {
  const formatProp = (v: number | undefined) => {
    if (v === undefined || Number.isNaN(v)) return '';
    if (v === 0 && !allowEmpty) return '';
    return String(v);
  };

  const [draft, setDraft] = useState<string>(() => formatProp(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatProp(value));
    }
  }, [value, focused]);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    // Select all on focus so typing immediately replaces the previous number
    requestAnimationFrame(() => e.target.select());
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);

    if (raw === '' || raw === '-') {
      onEmptyChange?.(true);
      onChange(0);
      return;
    }

    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      onEmptyChange?.(false);
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft === '' || draft === '-') {
      setDraft('');
      onChange(0);
      return;
    }
    let parsed = Number(draft);
    if (Number.isNaN(parsed)) {
      setDraft('');
      onChange(0);
      return;
    }
    if (typeof min === 'number') parsed = Math.max(min, parsed);
    if (typeof max === 'number') parsed = Math.min(max, parsed);
    onChange(parsed);
    setDraft(parsed === 0 && !allowEmpty ? '' : String(parsed));
  };

  return (
    <input
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      required={required}
      placeholder={placeholder}
      value={draft}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
      className={cn(className)}
    />
  );
};
