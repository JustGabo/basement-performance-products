"use client";

import { useRef, useState } from "react";
import { quoteCopy, type QuoteLocale } from "@/lib/quotes/copy";
import { quoteFieldClass, quoteLabelClass } from "@/components/quotes/quote-form-fields";
import { saveQuoteSession } from "@/lib/quotes/client-sessions";
import { SERVICE_QUOTE_PRODUCT_SLUG } from "@/lib/quotes/service-slug";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const productLabels = {
  en: "Customer Service",
  es: "Atención al cliente",
} as const;

export function useCustomerServiceChat(locale: QuoteLocale) {
  const t = quoteCopy[locale];
  const productName = productLabels[locale];
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hintLoaded, setHintLoaded] = useState(false);
  const startInFlightRef = useRef(false);

  const openDialog = () => {
    setError(null);
    setOpen(true);
    if (!hintLoaded) {
      setHintLoaded(true);
      void fetch("/api/quotes/contact-hint", { cache: "no-store" })
        .then((response) => response.json())
        .then((data: { customer?: { email: string; fullName: string } | null }) => {
          if (data.customer?.email) setEmail((current) => current || data.customer!.email);
          if (data.customer?.fullName) setFullName((current) => current || data.customer!.fullName);
        })
        .catch(() => undefined);
    }
  };

  const startServiceChat = async (event: React.FormEvent) => {
    event.preventDefault();
    if (startInFlightRef.current || starting) return;
    startInFlightRef.current = true;
    setStarting(true);
    setError(null);
    try {
      const response = await fetch("/api/quotes/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: SERVICE_QUOTE_PRODUCT_SLUG,
          productName,
          customerEmail: email,
          customerName: fullName,
          locale,
          requestKind: "service",
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        conversationId?: string;
        accessToken?: string;
      };
      if (!response.ok || !data.conversationId || !data.accessToken) {
        throw new Error(data.error ?? "Could not start chat.");
      }
      saveQuoteSession({
        id: data.conversationId,
        token: data.accessToken,
        productName,
        status: "reviewing",
        updatedAt: new Date().toISOString(),
      });
      window.location.href = `/quotes/${data.conversationId}?token=${encodeURIComponent(data.accessToken)}${locale === "es" ? "&lang=es" : ""}`;
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "Could not start chat.");
    } finally {
      startInFlightRef.current = false;
      setStarting(false);
    }
  };

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90svh] overflow-x-hidden overflow-y-auto border-foreground/15 bg-panel sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold uppercase">{t.serviceDialogTitle}</DialogTitle>
          <DialogDescription className="text-xs text-foreground/55">{t.serviceDialogDescription}</DialogDescription>
        </DialogHeader>
        <form className="flex min-w-0 flex-col gap-4 overflow-x-hidden" onSubmit={startServiceChat}>
          <label className={quoteLabelClass}>
            {t.email}
            <input
              className={quoteFieldClass}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label className={quoteLabelClass}>
            {t.fullName}
            <input
              className={quoteFieldClass}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />
          </label>
          {error ? <p className="text-xs text-red-400">{error}</p> : null}
          <button
            className="flex min-h-12 cursor-pointer items-center justify-center bg-brand text-[10px] font-black text-black uppercase disabled:opacity-50"
            type="submit"
            disabled={starting}
          >
            {starting ? t.sending : t.serviceOpenChat}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );

  return { openDialog, dialog, starting };
}