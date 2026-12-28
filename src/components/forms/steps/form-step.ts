/** A part of a long form that is filled in on its own. */
export type FormStep<Field extends string> = {
  name: string;
  title: string;
  /** Empty for the last look before sending. */
  fields: readonly Field[];
};

/** What is wrong, in words, by field. */
export type Problems<Field extends string> = Partial<Record<Field, string>>;

export const stepOf = <Field extends string>(
  steps: readonly FormStep<Field>[],
  field: Field
): number => steps.findIndex(({ fields }) => fields.includes(field));

/** The furthest step that may be open: the first with a mistake, or the last. */
export function furthestStep<Field extends string>(
  steps: readonly FormStep<Field>[],
  problems: Problems<Field>
): number {
  const wrong = steps.findIndex(({ fields }) =>
    fields.some((field) => problems[field])
  );
  return wrong === -1 ? steps.length - 1 : wrong;
}

/** Words of a list, with the one that was typed but not added yet. */
export const withTyped = (words: readonly string[], typed: string): string[] =>
  [...new Set([...words, typed.trim()])].filter(Boolean);

const QUOTED = /"(\w+)"/g;

/**
 * The field the database refused. Postgres names a column in quotes, or a rule
 * called after the table and the column.
 */
export function refusedField<Field extends string>(
  error: unknown,
  fields: readonly Field[]
): Field | undefined {
  const { message = "" } = (error ?? {}) as { message?: string };
  const names = [...message.matchAll(QUOTED)].map(([, name]) => `_${name}_`);
  return fields.find((field) =>
    names.some((name) => name.includes(`_${field}_`))
  );
}
