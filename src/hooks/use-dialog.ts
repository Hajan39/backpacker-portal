import { useState } from "react";

export type UseConfirmDialogReturn = {
  isOpen: boolean;
  openDialog: () => void;
  closeDialog: (open: boolean) => void;
  confirmData: {
    title: string;
    description?: string;
    variant?: "default" | "destructive";
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
  } | null;
  setConfirmData: (data: UseConfirmDialogReturn["confirmData"]) => void;
};

/**
 * Hook for managing confirm dialog state
 *
 * @example
 * ```tsx
 * const confirm = useConfirmDialog();
 *
 * const handleDelete = () => {
 *   confirm.setConfirmData({
 *     title: "Delete item?",
 *     description: "This action cannot be undone",
 *     variant: "destructive",
 *     onConfirm: async () => {
 *       await deleteItem();
 *     }
 *   });
 *   confirm.openDialog();
 * };
 *
 * return (
 *   <>
 *     <Button onClick={handleDelete}>Delete</Button>
 *     {confirm.confirmData && (
 *       <ConfirmDialog
 *         open={confirm.isOpen}
 *         onOpenChange={confirm.closeDialog}
 *         {...confirm.confirmData}
 *       />
 *     )}
 *   </>
 * );
 * ```
 */
export const useConfirmDialog = (): UseConfirmDialogReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmData, setConfirmData] =
    useState<UseConfirmDialogReturn["confirmData"]>(null);

  const openDialog = () => setIsOpen(true);
  const closeDialog = (open: boolean) => setIsOpen(open);

  return {
    isOpen,
    openDialog,
    closeDialog,
    confirmData,
    setConfirmData,
  };
};
