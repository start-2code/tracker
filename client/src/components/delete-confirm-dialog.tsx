import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  clientName?: string;
  count?: number;
  isPending?: boolean;
}

export function DeleteConfirmDialog({ open, onOpenChange, onConfirm, clientName, count, isPending }: DeleteConfirmDialogProps) {
  const isBatch = count !== undefined && count > 0;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{isBatch ? `Delete ${count} Client${count > 1 ? "s" : ""}` : "Delete Client"}</AlertDialogTitle>
          <AlertDialogDescription>
            {isBatch ? (
              <>Are you sure you want to delete <span className="font-medium">{count} selected client{count > 1 ? "s" : ""}</span>? This action cannot be undone.</>
            ) : (
              <>Are you sure you want to delete <span className="font-medium">{clientName}</span>? This action cannot be undone.</>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground"
            disabled={isPending}
            data-testid="button-confirm-delete"
          >
            {isPending ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
