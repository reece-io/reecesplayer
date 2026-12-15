import React from 'react';

interface ConsoleSliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  className?: string;
}

export const ConsoleSlider: React.FC<ConsoleSliderProps> = ({
  value,
  min,
  max,
  step,
  onChange,
  ariaLabel,
  className = 'w-48 sm:w-56',
}) => {
  const clamped = Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
  const span = Math.max(0.0001, max - min);
  const pct = Math.max(0, Math.min(100, ((clamped - min) / span) * 100));

  const handleUpdate = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const rounded = Math.round(parsed * 1000) / 1000;
    onChange(Math.max(min, Math.min(max, rounded)));
  };

  return (
    <input
      type="range"
      data-nav-item
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={clamped}
      onInput={(e) => handleUpdate((e.target as HTMLInputElement).value)}
      onChange={(e) => handleUpdate(e.target.value)}
      style={{ '--slider-pct': `${pct}%` } as React.CSSProperties}
      className={`console-slider cursor-pointer ${className}`}
    />
  );
};
