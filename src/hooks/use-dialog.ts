import { useState } from "react";

export type UseConfirmDialogReturn = {
  isOpen: boolean;
  openDialog: () => void;
  closeDialog: (open: boolean) => void;
  confirmData: {
    title: string;
    description?: string;
    variant?: "default" | "destructive";
    confirmText?: string;
    cancelText?: string;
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

export type UseAlertDialogReturn = {
  isOpen: boolean;
  openDialog: () => void;
  closeDialog: (open: boolean) => void;
  alertData: {
    title: string;
    description?: string;
    variant?: "info" | "warning" | "error";
    confirmText?: string;
  } | null;
  setAlertData: (data: UseAlertDialogReturn["alertData"]) => void;
};

/**
 * Hook for managing alert dialog state
 *
 * @example
 * ```tsx
 * const alert = useAlertDialog();
 *
 * const showWarning = () => {
 *   alert.setAlertData({
 *     title: "Warning",
 *     description: "Please check your input",
 *     variant: "warning"
 *   });
 *   alert.openDialog();
 * };
 *
 * return (
 *   <>
 *     <Button onClick={showWarning}>Show Warning</Button>
 *     {alert.alertData && (
 *       <AlertDialog
 *         open={alert.isOpen}
 *         onOpenChange={alert.closeDialog}
 *         {...alert.alertData}
 *       />
 *     )}
 *   </>
 * );
 * ```
 */
export const useAlertDialog = (): UseAlertDialogReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [alertData, setAlertData] =
    useState<UseAlertDialogReturn["alertData"]>(null);

  const openDialog = () => setIsOpen(true);
  const closeDialog = (open: boolean) => setIsOpen(open);

  return {
    isOpen,
    openDialog,
    closeDialog,
    alertData,
    setAlertData,
  };
};
