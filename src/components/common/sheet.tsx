// biome-ignore lint/performance/noNamespaceImport: Radix UI standard pattern
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type React from "react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  side: "bottom" | "right";
  children: React.ReactNode;
  footer?: React.ReactNode;
  onCloseAutoFocus?: (event: Event) => void;
};

const SIDES = {
  bottom:
    "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl",
  right:
    "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 w-80 max-w-[85vw]",
};

/** A Radix dialog docked to an edge: focus trap, Escape and focus return. */
export function Sheet({
  open,
  onOpenChange,
  title,
  side,
  children,
  footer,
  onCloseAutoFocus,
}: SheetProps) {
  const { t } = useTranslation();
  // There is no Dialog.Trigger, so remember what to give the focus back to.
  const opener = useRef<HTMLElement | null>(null);

  const restoreFocus = (event: Event) => {
    event.preventDefault();
    opener.current?.focus();
  };

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-[100] bg-slate-900/50 data-[state=closed]:animate-out data-[state=open]:animate-in" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "fixed z-[100] flex flex-col bg-white shadow-xl data-[state=closed]:animate-out data-[state=open]:animate-in motion-reduce:animate-none",
            SIDES[side]
          )}
          onCloseAutoFocus={onCloseAutoFocus ?? restoreFocus}
          onOpenAutoFocus={() => {
            opener.current = document.activeElement as HTMLElement | null;
          }}
        >
          <div className="flex items-center justify-between border-slate-200/70 border-b py-2 pr-2 pl-4">
            <Dialog.Title className="font-semibold text-lg text-slate-900">
              {title}
            </Dialog.Title>
            <Dialog.Close
              aria-label={t("ui.sheet.close", "Close")}
              className="inline-flex size-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            {children}
          </div>
          {footer && (
            <div className="border-slate-200/70 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
