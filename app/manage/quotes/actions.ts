"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertQuoteStaffWriter, quoteStaffRedirectBase } from "@/lib/quotes/staff-access";
import { sendQuoteReadyEmail } from "@/lib/email/resend";
import { buildQuoteReadyEmail } from "@/lib/quotes/offer-email";
import type { QuoteLocale } from "@/lib/quotes/copy";
import { insertMessage, markStaffRead } from "@/lib/quotes/server";
import { createInternationalDraftOrder, hasShopifyAdminConfig } from "@/lib/shopify/admin";
import { getCustomLineVariantId } from "@/lib/shopify/custom-line-variant";
import { isServiceQuoteConversation } from "@/lib/quotes/service-slug";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
}

function destination(path: string, type: "saved" | "error", message: string) {
  return `${path}?${type}=${encodeURIComponent(message)}`;
}

function serviceShippingAddress(conversation: {
  customer_name: string;
  country: string | null;
  city: string | null;
  region: string | null;
  postal_code: string | null;
  phone: string | null;
}) {
  const [firstName, ...rest] = conversation.customer_name.split(" ");
  return {
    firstName: firstName || conversation.customer_name,
    lastName: rest.join(" ") || conversation.customer_name,
    country: conversation.country?.trim() || "Dominican Republic",
    city: conversation.city?.trim() || "Santo Domingo",
    province: conversation.region?.trim() ?? "",
    zip: conversation.postal_code?.trim() || "10101",
    phone: conversation.phone ?? "",
  };
}

export async function sendQuoteOffer(formData: FormData) {
  const admin = await assertQuoteStaffWriter();
  const redirectBase = quoteStaffRedirectBase(formData);
  const conversationId = String(formData.get("conversation_id") ?? "");
  const shippingDollars = Number(formData.get("shipping_dollars") ?? 0);
  const productDollars = Number(formData.get("product_dollars") ?? NaN);
  const useCustomLineVariant = formData.get("use_custom_line_variant") === "on";
  const manualInvoiceUrl = String(formData.get("manual_invoice_url") ?? "").trim();
  const staffNote = String(formData.get("staff_note") ?? "").trim();

  if (!conversationId || !Number.isFinite(shippingDollars) || shippingDollars < 0) {
    redirect(destination(`${redirectBase}/${conversationId || ""}`, "error", "Invalid shipping amount."));
  }

  const shippingCents = Math.round(shippingDollars * 100);

  const { data: conversation, error } = await admin
    .from("quote_conversations")
    .select("*")
    .eq("id", conversationId)
    .maybeSingle();

  if (error || !conversation) {
    redirect(destination(`${redirectBase}/${conversationId}`, "error", error?.message ?? "Conversation not found."));
  }

  const isService = isServiceQuoteConversation(conversation.product_slug);
  const shippingIncomplete =
    !conversation.country?.trim() || !conversation.city?.trim() || !conversation.postal_code?.trim();

  const canAutoCustomLineDraft =
    isService && useCustomLineVariant && Boolean(getCustomLineVariantId()) && hasShopifyAdminConfig();

  // A stale pre-filled invoice URL must not block a new auto draft (common when resending).
  const invoiceUrlFromForm = canAutoCustomLineDraft ? "" : manualInvoiceUrl;

  let merchandiseId = conversation.merchandise_id;
  let quantity = conversation.quantity || 1;
  let unitPriceCents = conversation.unit_price_cents ?? 0;

  if (isService && useCustomLineVariant) {
    if (!Number.isFinite(productDollars) || productDollars < 0) {
      redirect(destination(`${redirectBase}/${conversationId}`, "error", "Enter a valid product line amount."));
    }
    unitPriceCents = Math.round(productDollars * 100);
    quantity = 1;

    const customVariantId = getCustomLineVariantId();
    if (canAutoCustomLineDraft) {
      if (!customVariantId) {
        redirect(
          destination(
            `${redirectBase}/${conversationId}`,
            "error",
            "Set SHOPIFY_CUSTOM_LINE_VARIANT_ID or paste a manual Shopify invoice URL.",
          ),
        );
      }
      merchandiseId = customVariantId;
    } else if (!invoiceUrlFromForm) {
      redirect(
        destination(
          `${redirectBase}/${conversationId}`,
          "error",
          "Set SHOPIFY_CUSTOM_LINE_VARIANT_ID or paste a manual Shopify invoice URL.",
        ),
      );
    }
  }

  let invoiceUrl = invoiceUrlFromForm;
  let draftOrderId: string | null = null;
  const locale = (conversation.locale === "es" ? "es" : "en") as QuoteLocale;

  if (!invoiceUrl) {
    if (!hasShopifyAdminConfig()) {
      redirect(
        destination(
          `${redirectBase}/${conversationId}`,
          "error",
          "Add a manual Shopify invoice URL or configure Shopify Admin API credentials (token or client ID + secret).",
        ),
      );
    }
    if (!merchandiseId) {
      const serviceHint = isService
        ? "Paste a Shopify invoice URL, or enable the custom line product with line price and Admin API."
        : "This product has no Shopify variant id for draft orders.";
      redirect(destination(`${redirectBase}/${conversationId}`, "error", serviceHint));
    }

    if (!isService && shippingIncomplete) {
      redirect(destination(`${redirectBase}/${conversationId}`, "error", "Customer shipping details are incomplete."));
    }

    try {
      const shippingAddress = isService
        ? serviceShippingAddress(conversation)
        : (() => {
            const [firstName, ...rest] = conversation.customer_name.split(" ");
            return {
              firstName: firstName || conversation.customer_name,
              lastName: rest.join(" ") || conversation.customer_name,
              country: conversation.country?.trim() || "US",
              city: conversation.city?.trim() || "Pending",
              province: conversation.region ?? "",
              zip: conversation.postal_code?.trim() || "00000",
              phone: conversation.phone ?? "",
            };
          })();
      const draft = await createInternationalDraftOrder({
        email: conversation.customer_email,
        merchandiseId,
        quantity,
        unitPriceCents,
        shippingCents,
        currency: conversation.currency,
        shippingTitle: isService
          ? locale === "es"
            ? "Envío local"
            : "Local shipping"
          : "International shipping",
        shippingAddress,
      });
      invoiceUrl = draft.invoiceUrl;
      draftOrderId = draft.draftOrderId;
    } catch (draftError) {
      redirect(
        destination(
          `${redirectBase}/${conversationId}`,
          "error",
          draftError instanceof Error ? draftError.message : "Shopify draft order failed.",
        ),
      );
    }
  }

  const productTotal = unitPriceCents * quantity;
  const totalCents = productTotal + shippingCents;

  const payload = {
    productName: conversation.product_name,
    quantity: isService && useCustomLineVariant ? quantity : conversation.quantity,
    unitPriceCents,
    shippingCents,
    totalCents,
    currency: conversation.currency,
    invoiceUrl,
    shippingLabel: isService
      ? (locale === "es" ? "Envío" : "Shipping")
      : undefined,
    serviceQuote: isService,
  };

  await insertMessage({
    conversationId,
    role: "staff",
    messageType: "offer",
    body: isService
      ? locale === "es"
        ? "Tu cotización está lista."
        : "Your quote is ready."
      : locale === "es"
        ? "Tu cotización internacional está lista."
        : "Your international quote is ready.",
    payload,
  });

  if (staffNote) {
    await insertMessage({
      conversationId,
      role: "staff",
      messageType: "text",
      body: staffNote,
    });
  }

  const conversationUpdate: Record<string, unknown> = {
    status: "quoted",
    offer_shipping_cents: shippingCents,
    invoice_url: invoiceUrl,
    shopify_draft_order_id: draftOrderId,
    offer_sent_at: new Date().toISOString(),
  };
  if (isService && useCustomLineVariant && canAutoCustomLineDraft) {
    conversationUpdate.merchandise_id = merchandiseId;
    conversationUpdate.unit_price_cents = unitPriceCents;
    conversationUpdate.quantity = quantity;
  }

  const { error: updateError } = await admin
    .from("quote_conversations")
    .update(conversationUpdate)
    .eq("id", conversationId);

  if (updateError) {
    redirect(destination(`${redirectBase}/${conversationId}`, "error", updateError.message));
  }

  const chatUrl = `${siteUrl()}/quotes/${conversationId}?token=${conversation.access_token}`;
  const email = buildQuoteReadyEmail({
    locale,
    customerName: conversation.customer_name,
    productName: conversation.product_name,
    quantity: conversation.quantity,
    unitPriceCents,
    shippingCents,
    currency: conversation.currency,
    chatUrl,
    invoiceUrl,
    serviceQuote: isService,
  });

  let emailNotice = "Quote sent and email delivered.";
  try {
    const emailResult = await sendQuoteReadyEmail({
      to: conversation.customer_email,
      subject: email.subject,
      html: email.html,
    });
    if (emailResult.skipped) {
      emailNotice = "Quote sent in chat. Email skipped (RESEND_API_KEY not set).";
    }
  } catch (emailError) {
    redirect(
      destination(
        `/manage/quotes/${conversationId}`,
        "error",
        emailError instanceof Error ? emailError.message : "Offer saved but email failed.",
      ),
    );
  }

  revalidatePath("/manage/quotes");
  revalidatePath("/account/quotes");
  revalidatePath(`${redirectBase}/${conversationId}`);
  revalidatePath(`/manage/quotes/${conversationId}`);
  revalidatePath(`/quotes/${conversationId}`);
  redirect(destination(`${redirectBase}/${conversationId}`, "saved", emailNotice));
}

export async function sendStaffReply(formData: FormData) {
  const redirectBase = quoteStaffRedirectBase(formData);
  const conversationId = String(formData.get("conversation_id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!conversationId || !body) {
    redirect(destination(`${redirectBase}/${conversationId || ""}`, "error", "Message is required."));
  }

  await assertQuoteStaffWriter();
  await insertMessage({
    conversationId,
    role: "staff",
    messageType: "text",
    body,
  });

  revalidatePath("/manage/quotes");
  revalidatePath("/account/quotes");
  revalidatePath(`${redirectBase}/${conversationId}`);
  revalidatePath(`/manage/quotes/${conversationId}`);
  revalidatePath(`/quotes/${conversationId}`);
  redirect(destination(`${redirectBase}/${conversationId}`, "saved", "Reply sent."));
}

export async function markQuoteStaffRead(conversationId: string) {
  if (!conversationId) return;
  await assertQuoteStaffWriter();
  await markStaffRead(conversationId);
  revalidatePath("/manage/quotes");
  revalidatePath("/account/quotes");
  revalidatePath(`/manage/quotes/${conversationId}`);
  revalidatePath(`/account/quotes/${conversationId}`);
}

export async function deleteQuoteConversation(formData: FormData) {
  const admin = await assertQuoteStaffWriter();
  const redirectBase = quoteStaffRedirectBase(formData);
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const listReturn = String(formData.get("list_return") ?? redirectBase).trim() || redirectBase;

  if (!conversationId) {
    redirect(destination(redirectBase, "error", "Conversation id is required."));
  }

  const { error } = await admin.from("quote_conversations").delete().eq("id", conversationId);

  if (error) {
    redirect(destination(`${redirectBase}/${conversationId}`, "error", error.message));
  }

  revalidatePath("/manage/quotes");
  revalidatePath("/account/quotes");
  revalidatePath("/quotes");
  revalidatePath(redirectBase);
  revalidatePath(`/manage/quotes/${conversationId}`);
  revalidatePath(`/account/quotes/${conversationId}`);
  revalidatePath(`/quotes/${conversationId}`);
  const savedMsg = listReturn.includes("lang=es") ? "Chat eliminado." : "Chat deleted.";
  redirect(destination(listReturn, "saved", savedMsg));
}
