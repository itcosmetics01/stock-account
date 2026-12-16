import { toast } from "sonner";

/** How long the Undo button stays available. */
export const UNDO_TOAST_DURATION_MS = 8_000;

/** A success toast with an Undo button: "Sale deleted · Undo". */
export const showUndoToast = (message: string, onUndo: () => void): void => {
  toast.success(message, {
    duration: UNDO_TOAST_DURATION_MS,
    action: { label: "Undo", onClick: onUndo },
  });
};
