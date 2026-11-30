"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteQuoteConversation } from "@/app/manage/quotes/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { QuoteLocale } from "@/lib/quotes/copy";

export function AdminDeleteQuoteDialog({
  conversationId,
  customerName,
  locale,
  redirectBase = "/manage/quotes",
}: {
  conversationId: string;
  customerName: string;
  locale: QuoteLocale;
  redirectBase?: string;
}) {
  const inFlightRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  const copy =
    locale === "es"
      ? {
          trigger: "Eliminar chat",
          title: "Eliminar conversación",
          body: `Se borrarán todos los mensajes de ${customerName}. El cliente ya no podrá abrir este chat.`,
          cancel: "Cancelar",
          confirm: "Eliminar",
          pending: "Eliminando…",
        }
      : {
          trigger: "Delete chat",
          title: "Delete conversation",
          body: `All messages for ${customerName} will be removed. The customer will no longer be able to open this chat.`,
          cancel: "Cancel",
          confirm: "Delete",
          pending: "Deleting…",
        };

  const handleSubmit = async (formData: FormData) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    try {
      await deleteQuoteConversation(formData);
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md border border-red-500/35 text-red-400 transition hover:border-red-400 hover:bg-red-500/10 hover:text-red-300"
          type="button"
          aria-label={copy.trigger}
          title={copy.trigger}
        >
          <Trash2 size={17} />
        </button>
      </DialogTrigger>
      <DialogContent className="border-foreground/15 bg-panel text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold uppercase text-red-400">{copy.title}</DialogTitle>
          <DialogDescription className="text-sm leading-6 text-foreground/60">{copy.body}</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-3">
          <input name="conversation_id" type="hidden" value={conversationId} />
          <input name="redirect_base" type="hidden" value={redirectBase} />
          <div className="flex gap-2">
            <button
              className="min-h-11 flex-1 cursor-pointer border border-foreground/20 bg-ink text-[10px] font-black uppercase"
              type="button"
              onClick={() => setOpen(false)}
            >
              {copy.cancel}
            </button>
            <button
              className="min-h-11 flex-1 cursor-pointer bg-red-600 text-[10px] font-black text-white uppercase disabled:cursor-not-allowed disabled:opacity-50"
              type="submit"
              disabled={pending}
            >
              {pending ? copy.pending : copy.confirm}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}