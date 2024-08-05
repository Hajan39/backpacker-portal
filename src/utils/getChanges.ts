import _ from "lodash";

export const getChanges = <T extends Record<string, any>>(
  original: T,
  updated: T
): Partial<T> => {
  return _.pickBy(
    updated,
    (value, key) => !_.isEqual(value, original[key])
  ) as Partial<T>;
};
