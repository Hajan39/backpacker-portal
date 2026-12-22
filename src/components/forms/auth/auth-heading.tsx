import { DialogDescription, DialogTitle } from "@ui/dialog";
import { createContext, type ReactNode, useContext } from "react";

/** True when an auth form is rendered inside the auth dialog. */
export const AuthDialogContext = createContext(false);

type AuthHeadingProps = {
  children: ReactNode;
  className: string;
};

/** Form heading; doubles as the accessible dialog title inside the auth dialog. */
export function AuthTitle({ children, className }: AuthHeadingProps) {
  const inDialog = useContext(AuthDialogContext);
  const heading = <h2 className={className}>{children}</h2>;
  return inDialog ? <DialogTitle asChild>{heading}</DialogTitle> : heading;
}

export function AuthDescription({ children, className }: AuthHeadingProps) {
  const inDialog = useContext(AuthDialogContext);
  const text = <p className={className}>{children}</p>;
  return inDialog ? (
    <DialogDescription asChild>{text}</DialogDescription>
  ) : (
    text
  );
}
