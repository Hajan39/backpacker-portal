import { type ComponentProps, useState } from "react";
import { FilterInput } from "./filter-input";

type ListFilterInputProps = Omit<
  ComponentProps<typeof FilterInput>,
  "value" | "onChange"
> & {
  values: string[];
  onChange: (values: string[]) => void;
};

const parse = (text: string): string[] =>
  text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

/** Comma-separated values. Keeps the text as typed, spaces and commas too. */
export function ListFilterInput({
  values,
  onChange,
  ...props
}: ListFilterInputProps) {
  const [text, setText] = useState(values.join(", "));
  // Changed from outside, for example by "clear filters".
  const shown = parse(text).join() === values.join() ? text : values.join(", ");
  return (
    <FilterInput
      {...props}
      onChange={(next) => {
        setText(next);
        onChange(parse(next));
      }}
      value={shown}
    />
  );
}
