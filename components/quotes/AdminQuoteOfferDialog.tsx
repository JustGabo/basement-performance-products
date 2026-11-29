"use client";

import { useRef, useState } from "react";
import { sendQuoteOffer } from "@/app/manage/quotes/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatMoney, type QuoteLocale } from "@/lib/quotes/copy";

export function AdminQuoteOfferDialog({
  conversationId,
  locale,
  productTotalCents,
  currency,
  defaultShippingDollars,
  defaultProductDollars = "",
  defaultInvoiceUrl,
  adminApiConfigured,
  serviceChat = false,
  customLineVariantConfigured = false,
  redirectBase = "/manage/quotes",
}: {
  conversationId: string;
  locale: QuoteLocale;
  productTotalCents: number;
  currency: string;
  defaultShippingDollars: string;
  defaultProductDollars?: string;
  defaultInvoiceUrl: string;
  adminApiConfigured: boolean;
  serviceChat?: boolean;
  customLineVariantConfigured?: boolean;
  redirectBase?: string;
}) {
  const inputClass =
    "min-h-11 border border-foreground/15 bg-ink px-3 text-sm normal-case outline-none focus:border-brand";
  const labelClass = "flex flex-col gap-1 text-[10px] font-bold uppercase";
  const inFlightRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [useCustomLine, setUseCustomLine] = useState(
    Boolean(serviceChat && customLineVariantConfigured && adminApiConfigured),
  );

  const autoCustomLine = serviceChat && useCustomLine && customLineVariantConfigured && adminApiConfigured;
  const manualUrlRequired = serviceChat
    ? !autoCustomLine
    : !adminApiConfigured;

  const handleSubmit = async (formData: FormData) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    try {
      await sendQuoteOffer(formData);
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="shrink-0 cursor-pointer bg-brand px-3 py-2 text-[9px] font-black tracking-[.04em] text-black uppercase hover:bg-[#d99f00] max-lg:px-2.5"
          type="button"
        >
          Send quote + email
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto border-foreground/15 bg-panel text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold uppercase">Send quote + email</DialogTitle>
          <DialogDescription className="text-xs text-foreground/50">
            {serviceChat
              ? autoCustomLine
                ? locale === "es"
                  ? "Atención al cliente — ingresa el precio de la línea y el envío; Shopify genera el invoice automáticamente."
                  : "Customer service — enter line price and shipping; Shopify creates the invoice automatically."
                : locale === "es"
                  ? "Atención al cliente — pega el link de checkout de Shopify o activa el artículo personalizado si está configurado."
                  : "Customer service — paste the Shopify checkout link, or use the custom line product when configured."
              : `Catalog line ${formatMoney(productTotalCents, currency, locale)} · customer receives chat update and email.`}
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-3">
          <input name="conversation_id" type="hidden" value={conversationId} />
          <input name="redirect_base" type="hidden" value={redirectBase} />

          {serviceChat && customLineVariantConfigured ? (
            <label className="flex cursor-pointer items-center gap-2 text-[10px] font-bold uppercase">
              <input
                checked={useCustomLine}
                className="size-4 accent-brand"
                name="use_custom_line_variant"
                type="checkbox"
                value="on"
                onChange={(event) => setUseCustomLine(event.target.checked)}
              />
              {locale === "es"
                ? "Usar artículo personalizado (Shopify)"
                : "Use custom line product (Shopify)"}
            </label>
          ) : null}

          {serviceChat && useCustomLine && customLineVariantConfigured ? (
            <label className={labelClass}>
              {locale === "es" ? "Precio de la línea (USD)" : "Product line (USD)"}
              <input
                className={inputClass}
                name="product_dollars"
                type="number"
                min={0}
                step="0.01"
                defaultValue={defaultProductDollars}
                required={autoCustomLine}
              />
            </label>
          ) : null}

          <label className={labelClass}>
            {serviceChat
              ? locale === "es"
                ? "Envío (USD)"
                : "Shipping (USD)"
              : locale === "es"
                ? "Envío internacional (USD)"
                : "International shipping (USD)"}
            <input
              className={inputClass}
              name="shipping_dollars"
              type="number"
              min={0}
              step="0.01"
              defaultValue={defaultShippingDollars}
              required
            />
          </label>
          {autoCustomLine ? (
            <p className="text-[11px] leading-5 text-foreground/55">
              {locale === "es"
                ? "Shopify creará un checkout nuevo con el precio de la línea. No hace falta pegar URL."
                : "Shopify will create a new checkout from the line price. No invoice URL needed."}
            </p>
          ) : (
            <label className={labelClass}>
              Shopify invoice URL {manualUrlRequired ? "(required)" : "(optional)"}
              <input
                className={inputClass}
                name="manual_invoice_url"
                type="url"
                placeholder="https://checkout.shopify.com/..."
                defaultValue={defaultInvoiceUrl}
                required={manualUrlRequired}
              />
            </label>
          )}
          <label className={labelClass}>
            Note (optional)
            <textarea className={`${inputClass} min-h-20 py-2`} name="staff_note" />
          </label>
          <button
            className="min-h-12 cursor-pointer bg-brand text-[10px] font-black text-black uppercase disabled:cursor-not-allowed disabled:opacity-50"
            type="submit"
            disabled={pending}
          >
            {pending ? "Sending…" : "Send quote + email"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}