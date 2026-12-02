"use client";

import { useState } from "react";
import { Loader2, MoreVertical, Trash2 } from "lucide-react";
import { deleteQuoteConversation } from "@/app/manage/quotes/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { QuoteLocale } from "@/lib/quotes/copy";

function labels(locale: QuoteLocale) {
  if (locale === "es") {
    return {
      menu: "Opciones del chat",
      delete: "Eliminar chat",
      deleteTitle: "¿Eliminar este chat?",
      deleteConfirm:
        "Se borrarán todos los mensajes y datos de esta cotización. Esta acción no se puede deshacer.",
      cancel: "Cancelar",
      confirm: "Eliminar",
      deleting: "Eliminando…",
    };
  }
  return {
    menu: "Chat options",
    delete: "Delete chat",
    deleteTitle: "Delete this chat?",
    deleteConfirm: "All messages and quote data for this conversation will be removed. This cannot be undone.",
    cancel: "Cancel",
    confirm: "Delete",
    deleting: "Deleting…",
  };
}

export function AdminQuoteListItemMenu({
  conversationId,
  productName,
  customerName,
  locale,
  redirectBase,
  listReturnUrl,
  disabled,
}: {
  conversationId: string;
  productName: string;
  customerName: string;
  locale: QuoteLocale;
  redirectBase: string;
  /** After delete, navigate here (list URL with current tab/lang). */
  listReturnUrl: string;
  disabled?: boolean;
}) {
  const t = labels(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const openDelete = () => {
    setMenuOpen(false);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    setPending(true);
    try {
      const formData = new FormData();
      formData.set("conversation_id", conversationId);
      formData.set("redirect_base", redirectBase);
      formData.set("list_return", listReturnUrl);
      await deleteQuoteConversation(formData);
    } finally {
      setPending(false);
      setDeleteOpen(false);
    }
  };

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-foreground/40 transition hover:bg-foreground/8 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={t.menu}
            disabled={disabled || pending}
            onClick={(event) => event.preventDefault()}
          >
            {pending ? (
              <Loader2 className="animate-spin" size={16} aria-hidden />
            ) : (
              <MoreVertical size={16} aria-hidden />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="left" align="start" collisionPadding={12}>
          <DropdownMenuItem
            className="text-red-400 focus:text-red-300"
            onSelect={(event) => {
              event.preventDefault();
              openDelete();
            }}
          >
            <Trash2 size={15} aria-hidden />
            {t.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={deleteOpen} onOpenChange={(open) => !pending && setDeleteOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.deleteTitle}</DialogTitle>
            <DialogDescription>{t.deleteConfirm}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-foreground/70">
            <span className="font-semibold text-foreground">{productName}</span>
            <span className="text-foreground/50"> · {customerName}</span>
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              className="min-h-10 cursor-pointer border border-foreground/15 px-4 text-xs font-bold uppercase tracking-wide text-foreground/70 hover:border-foreground/30"
              disabled={pending}
              onClick={() => setDeleteOpen(false)}
            >
              {t.cancel}
            </button>
            <button
              type="button"
              className="min-h-10 cursor-pointer bg-red-600 px-4 text-xs font-bold uppercase tracking-wide text-white hover:bg-red-500 disabled:opacity-60"
              disabled={pending}
              onClick={() => void confirmDelete()}
            >
              {pending ? t.deleting : t.confirm}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}