"use client";

/**
 * One choice out of a few short options. The selected one is a filled pill that slides
 * across, the same blue fill every selected chip in Andiamo uses.
 */
export function Segmented<T extends string | number>({
  label,
  showLabel = true,
  value,
  options,
  word,
  onChange,
  className = "",
}: {
  label: string;
  showLabel?: boolean;
  value: T;
  options: readonly T[];
  word: (v: T) => string;
  onChange: (v: T) => void;
  className?: string;
}) {
  const at = Math.max(0, options.indexOf(value));
  return (
    <fieldset className={`segmented ${className}`}>
      <legend className={showLabel ? undefined : "sr-only"}>{label}</legend>
      <div style={{ ["--n" as string]: options.length, ["--at" as string]: at }}>
        <span className="segmented-thumb" aria-hidden="true" />
        {options.map((option) => (
          <button key={String(option)} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
            {word(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
