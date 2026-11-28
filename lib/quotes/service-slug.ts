export const SERVICE_QUOTE_PRODUCT_SLUG = "customer-service";

export function isServiceQuoteConversation(productSlug: string | null | undefined) {
  return productSlug === SERVICE_QUOTE_PRODUCT_SLUG;
}