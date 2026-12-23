import type React from "react";

type ToggleProps = {
  checked: boolean;
  onChange: () => void;
  /** What the switch controls, for screen readers. */
  label: string;
  disabled?: boolean;
};

const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  disabled,
  label,
}) => {
  return (
    <label className="relative inline-flex cursor-pointer touch-manipulation items-center">
      <input
        aria-label={label}
        checked={checked}
        className="peer sr-only"
        disabled={disabled}
        onChange={onChange}
        type="checkbox"
      />
      {/*
       * `relative` on the track is required so that `after:absolute`
       * (the thumb) is positioned relative to the track, not the label.
       */}
      <div className="relative h-6 w-11 rounded-full bg-gray-200 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-50" />
    </label>
  );
};

export { Toggle };
