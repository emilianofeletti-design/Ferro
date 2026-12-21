import React, { useEffect, useRef, useState } from 'react';

interface NumericInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  decimal?: boolean;
  allowEmpty?: boolean;
  fallback?: number;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
}

/**
 * Controlled numeric input that never eats decimal points ("82." / "82,"),
 * never snaps intermediate digits ("1" -> "2" when typing "12"),
 * and never triggers silent HTML5 step-validation form submission blocks.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  min,
  max,
  decimal = false,
  allowEmpty = false,
  fallback,
  placeholder,
  className,
  ariaLabel,
  id,
  disabled,
}) => {
  const formatVal = (v: number): string => {
    if (!Number.isFinite(v)) return '';
    return String(v);
  };

  const [raw, setRaw] = useState<string>(() => formatVal(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setRaw(formatVal(value));
    }
  }, [value]);

  const clampValue = (n: number): number => {
    let result = n;
    if (typeof min === 'number' && result < min) result = min;
    if (typeof max === 'number' && result > max) result = max;
    if (!decimal) result = Math.round(result);
    return result;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    // Allow user to clear freely while typing
    if (input === '') {
      setRaw('');
      if (allowEmpty) {
        onChange(clampValue(fallback ?? min ?? 0));
      }
      return;
    }

    // Normalize Italian/European comma to dot
    const normalized = input.replace(',', '.');

    // Validate character pattern while allowing intermediate decimal typing like "82." or "."
    const pattern = decimal
      ? (typeof min === 'number' && min >= 0 ? /^\d*\.?\d*$/ : /^-?\d*\.?\d*$/)
      : (typeof min === 'number' && min >= 0 ? /^\d*$/ : /^-?\d*$/);

    if (!pattern.test(normalized)) {
      return;
    }

    setRaw(input);

    // Avoid committing incomplete states like "-", ".", "-."
    if (normalized === '-' || normalized === '.' || normalized === '-.') {
      return;
    }

    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) return;

    // Only clamp upper bound immediately if user exceeds max dramatically;
    // Wait until blur before clamping min so typing "10" with min=2 doesn't snap "1" -> "2"!
    if (typeof max === 'number' && parsed > max) {
      onChange(max);
    } else if (typeof min === 'number' && parsed < min) {
      // Allow intermediate typing (e.g. typing "1" on the way to "15" when min=15)
      // Do not clamp up yet; commit on blur
      return;
    } else {
      onChange(decimal ? parsed : Math.round(parsed));
    }
  };

  const handleFocus = () => {
    focusedRef.current = true;
  };

  const handleBlur = () => {
    focusedRef.current = false;
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '' || normalized === '-' || normalized === '.' || normalized === '-.') {
      const next = clampValue(fallback ?? min ?? 0);
      onChange(next);
      setRaw(formatVal(next));
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) {
      const next = clampValue(fallback ?? value);
      onChange(next);
      setRaw(formatVal(next));
      return;
    }
    const clamped = clampValue(parsed);
    onChange(clamped);
    setRaw(formatVal(clamped));
  };

  return (
    <input
      id={id}
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={raw}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      className={className}
    />
  );
};
